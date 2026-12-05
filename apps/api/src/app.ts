import "reflect-metadata";
import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Req,
  Module,
  Inject,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
  Catch,
  HttpException,
  type ExceptionFilter,
  type ArgumentsHost,
} from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import express, { type Request } from "express";
import { toNodeHandler, fromNodeHeaders } from "better-auth/node";
import { ZodError } from "zod";
import {
  createDataSource,
  OrganizationEntity,
  MembershipEntity,
  ProjectEntity,
  TeamEntity,
  AuditEntity,
  type DataSource,
} from "@ei/database";
import {
  Id,
  OrganizationInput,
  ProjectInput,
  ProjectPatch,
  TeamInput,
} from "@ei/contracts";
import { createAuth } from "./auth.js";
import type { Config } from "./config.js";
import { openapi } from "./openapi.js";

type SessionRequest = Request & { userId: string };
const DB = Symbol("database");
@Catch()
class ErrorFilter implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse();
    const status =
      error instanceof HttpException
        ? error.getStatus()
        : error instanceof ZodError
          ? 400
          : 500;
    response.status(status).json({
      message:
        error instanceof ZodError
          ? "Invalid request"
          : error instanceof HttpException
            ? error.message
            : "An unexpected error occurred",
      ...(error instanceof ZodError
        ? {
            issues: error.issues.map((i) => ({
              path: i.path,
              message: i.message,
            })),
          }
        : {}),
    });
  }
}
@Controller("v1")
class ApiController {
  constructor(@Inject(DB) private readonly db: DataSource) {}
  private async access(userId: string, organizationId: string, write = false) {
    Id.parse(organizationId);
    const membership = await this.db
      .getRepository(MembershipEntity)
      .findOneBy({ organizationId, userId });
    if (!membership) throw new NotFoundException("Organization not found");
    if (write && !["owner", "manager"].includes(membership.role))
      throw new ForbiddenException("Management permission required");
    return membership;
  }
  @Get("organizations") async organizations(@Req() req: SessionRequest) {
    const memberships = await this.db
      .getRepository(MembershipEntity)
      .findBy({ userId: req.userId });
    return Promise.all(
      memberships.map(async (m) => ({
        ...(await this.db
          .getRepository(OrganizationEntity)
          .findOneByOrFail({ id: m.organizationId })),
        role: m.role,
      })),
    );
  }
  @Post("organizations") async createOrganization(
    @Req() req: SessionRequest,
    @Body() body: unknown,
  ) {
    const owner = await this.db
      .getRepository(MembershipEntity)
      .findOneBy({ userId: req.userId, role: "owner" });
    if (!owner) throw new ForbiddenException("Owner permission required");
    const input = OrganizationInput.parse(body);
    return this.db.transaction(async (m) => {
      const org = await m.save(OrganizationEntity, input);
      await m.save(MembershipEntity, {
        organizationId: org.id,
        userId: req.userId,
        role: "owner",
      });
      await m.save(AuditEntity, {
        organizationId: org.id,
        actorId: req.userId,
        action: "organization.create",
        resourceId: org.id,
      });
      return { ...org, role: "owner" };
    });
  }
  @Patch("organizations/:org") async updateOrganization(
    @Req() req: SessionRequest,
    @Param("org") org: string,
    @Body() body: unknown,
  ) {
    const membership = await this.access(req.userId, org, true);
    if (membership.role !== "owner")
      throw new ForbiddenException("Owner permission required");
    const input = OrganizationInput.parse(body);
    return this.db.transaction(async (m) => {
      await m.update(OrganizationEntity, { id: org }, input);
      await m.save(AuditEntity, {
        organizationId: org,
        actorId: req.userId,
        action: "organization.update",
        resourceId: org,
      });
      return m.findOneByOrFail(OrganizationEntity, { id: org });
    });
  }
  @Get("organizations/:org/projects") async projects(
    @Req() req: SessionRequest,
    @Param("org") org: string,
  ) {
    const member = await this.access(req.userId, org);
    const repository = this.db.getRepository(ProjectEntity);
    if (["owner", "manager"].includes(member.role))
      return repository.find({
        where: { organizationId: org },
        order: { createdAt: "DESC" },
      });
    return repository
      .createQueryBuilder("p")
      .where("p.organization_id = :org", { org })
      .andWhere(
        "EXISTS (SELECT 1 FROM project_grants g WHERE g.organization_id = p.organization_id AND g.project_id = p.id AND g.user_id = :userId)",
        { userId: req.userId },
      )
      .getMany();
  }
  @Get("organizations/:org/projects/:id") async project(
    @Req() req: SessionRequest,
    @Param("org") org: string,
    @Param("id") id: string,
  ) {
    Id.parse(id);
    const projects = await this.projects(req, org);
    const project = projects.find((p) => p.id === id);
    if (!project) throw new NotFoundException("Project not found");
    return project;
  }
  @Post("organizations/:org/projects") async createProject(
    @Req() req: SessionRequest,
    @Param("org") org: string,
    @Body() body: unknown,
  ) {
    await this.access(req.userId, org, true);
    const input = ProjectInput.parse(body);
    return this.db.transaction(async (m) => {
      const project = await m.save(ProjectEntity, {
        ...input,
        organizationId: org,
      });
      await m.save(AuditEntity, {
        organizationId: org,
        actorId: req.userId,
        action: "project.create",
        resourceId: project.id,
      });
      return project;
    });
  }
  @Patch("organizations/:org/projects/:id") async updateProject(
    @Req() req: SessionRequest,
    @Param("org") org: string,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    await this.access(req.userId, org, true);
    Id.parse(id);
    const input = ProjectPatch.parse(body);
    if (!Object.keys(input).length)
      throw new BadRequestException("No changes supplied");
    return this.db.transaction(async (m) => {
      const p = await m.findOneBy(ProjectEntity, { organizationId: org, id });
      if (!p) throw new NotFoundException("Project not found");
      const updated = await m.save(ProjectEntity, { ...p, ...input });
      await m.save(AuditEntity, {
        organizationId: org,
        actorId: req.userId,
        action: "project.update",
        resourceId: id,
      });
      return updated;
    });
  }
  @Delete("organizations/:org/projects/:id") async archiveProject(
    @Req() req: SessionRequest,
    @Param("org") org: string,
    @Param("id") id: string,
  ) {
    return this.updateProject(req, org, id, { status: "archived" });
  }
  @Get("organizations/:org/teams") async teams(
    @Req() req: SessionRequest,
    @Param("org") org: string,
  ) {
    await this.access(req.userId, org, true);
    return this.db
      .getRepository(TeamEntity)
      .find({ where: { organizationId: org }, order: { createdAt: "DESC" } });
  }
  @Post("organizations/:org/teams") async createTeam(
    @Req() req: SessionRequest,
    @Param("org") org: string,
    @Body() body: unknown,
  ) {
    await this.access(req.userId, org, true);
    const input = TeamInput.parse(body);
    return this.db.transaction(async (m) => {
      const team = await m.save(TeamEntity, { ...input, organizationId: org });
      await m.save(AuditEntity, {
        organizationId: org,
        actorId: req.userId,
        action: "team.create",
        resourceId: team.id,
      });
      return team;
    });
  }
  @Get("organizations/:org/audit") async audit(
    @Req() req: SessionRequest,
    @Param("org") org: string,
  ) {
    const membership = await this.access(req.userId, org, true);
    if (membership.role !== "owner")
      throw new ForbiddenException("Owner permission required");
    return this.db.getRepository(AuditEntity).find({
      where: { organizationId: org },
      order: { createdAt: "DESC" },
      take: 100,
    });
  }
}
export async function createApp(config: Config) {
  const db = await createDataSource(config.DATABASE_URL).initialize();
  const { auth, pool } = createAuth(config);
  @Module({
    controllers: [ApiController],
    providers: [{ provide: DB, useValue: db }],
  })
  class AppModule {}
  const app = await NestFactory.create(AppModule, {
    bodyParser: false,
    logger: config.NODE_ENV === "test" ? false : ["error", "warn", "log"],
  });
  const server = app.getHttpAdapter().getInstance();
  server.disable("x-powered-by");
  server.use(
    (_req: Request, res: express.Response, next: express.NextFunction) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cache-Control", "no-store");
      next();
    },
  );
  server.get("/openapi.json", (_req: Request, res: express.Response) =>
    res.json(openapi),
  );
  server.get("/health", (_req: Request, res: express.Response) =>
    res.json({ status: "ok" }),
  );
  server.get("/ready", async (_req: Request, res: express.Response) => {
    try {
      await db.query("SELECT 1");
      const pending = await db.showMigrations();
      res
        .status(pending ? 503 : 200)
        .json({ status: pending ? "migrations_pending" : "ready" });
    } catch {
      res.status(503).json({ status: "unavailable" });
    }
  });
  server.all("/api/auth/{*path}", toNodeHandler(auth));
  server.use(express.json({ limit: "64kb" }));
  server.use(
    "/v1",
    async (
      req: SessionRequest,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      try {
        if (
          !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
          req.headers.origin !== config.APP_ORIGIN
        ) {
          res.status(403).json({ message: "Untrusted request origin" });
          return;
        }
        const session = await auth.api.getSession({
          headers: fromNodeHeaders(req.headers),
        });
        if (!session) {
          res.status(401).json({ message: "Authentication required" });
          return;
        }
        req.userId = session.user.id;
        next();
      } catch {
        res.status(401).json({ message: "Authentication required" });
      }
    },
  );
  app.useGlobalFilters(new ErrorFilter());
  await app.init();
  return {
    app,
    db,
    auth,
    close: async () => {
      await app.close();
      await pool.end();
      await db.destroy();
    },
  };
}
