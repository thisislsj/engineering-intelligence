import { beforeAll, afterAll, describe, it, expect } from "vitest";
import { randomUUID, randomBytes } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
const exec = promisify(execFile);
import { Pool } from "pg";
import { createDataSource } from "@ei/database";
import { bootstrap } from "../dist/bootstrap.js";
import { createApp } from "../dist/app.js";
import { loadConfig } from "../dist/config.js";
const adminUrl = process.env.TEST_DATABASE_URL;
const suite = adminUrl ? describe : describe.skip;
suite("foundation on real PostgreSQL", () => {
  const name = "ei_test_" + randomUUID().replaceAll("-", "");
  const runtimeRole = name + "_role";
  const origin = "http://localhost:5173";
  let runtime: Awaited<ReturnType<typeof createApp>>;
  let admin: Pool;
  let databaseUrl: string;
  let base: string;
  let cookie: string;
  let org: string;
  let user: string;
  let project: string;
  async function request(
    path: string,
    method = "GET",
    body?: unknown,
    session = cookie,
    requestOrigin = origin,
  ) {
    return fetch(base + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        Origin: requestOrigin,
        ...(session ? { Cookie: session } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }
  beforeAll(async () => {
    admin = new Pool({ connectionString: adminUrl });
    await admin.query(`CREATE DATABASE "${name}"`);
    const url = new URL(adminUrl!);
    url.pathname = "/" + name;
    const db = await createDataSource(url.toString()).initialize();
    await db.runMigrations();
    expect(await db.showMigrations()).toBe(false);
    await db.runMigrations();
    await db.undoLastMigration();
    await db.runMigrations();
    databaseUrl = url.toString();
    const initialized = await bootstrap(db, {
      email: "owner@example.test",
      password: "synthetic-test-password-123",
      ownerName: "Demo Owner",
      name: "Synthetic Lab",
      timezone: "Asia/Colombo",
      baseCurrency: "USD",
    });
    org = initialized.organizationId;
    user = initialized.userId;
    await expect(
      bootstrap(db, {
        email: "second@example.test",
        password: "synthetic-test-password-123",
        ownerName: "Second Owner",
        name: "Second Lab",
        timezone: "UTC",
        baseCurrency: "USD",
      }),
    ).rejects.toThrow("already initialized");
    await db.query(
      `CREATE ROLE "${runtimeRole}" LOGIN PASSWORD 'synthetic_runtime_password'`,
    );
    await db.query("REVOKE CREATE ON SCHEMA public FROM PUBLIC");
    await db.query(`GRANT USAGE ON SCHEMA public TO "${runtimeRole}"`);
    await db.query(
      `GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA public TO "${runtimeRole}"`,
    );
    await db.query(
      `GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA public TO "${runtimeRole}"`,
    );
    await db.destroy();
    url.username = runtimeRole;
    url.password = "synthetic_runtime_password";
    runtime = await createApp(
      loadConfig({
        DATABASE_URL: url.toString(),
        APP_ORIGIN: origin,
        BETTER_AUTH_SECRET:
          "test-only-synthetic-secret-longer-than-32-characters",
        NODE_ENV: "test",
      }),
    );
    await runtime.app.listen(0, "127.0.0.1");
    const address = runtime.app.getHttpServer().address();
    base = `http://127.0.0.1:${address.port}`;
  });
  afterAll(async () => {
    await runtime?.close();
    await admin?.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
    await admin?.query(`DROP ROLE IF EXISTS "${runtimeRole}"`);
    await admin?.end();
  });
  it("runs with a database role that cannot perform DDL", async () => {
    await expect(
      runtime.db.query("CREATE TABLE forbidden_runtime_ddl(id integer)"),
    ).rejects.toThrow();
  });
  it("rejects unauthenticated access and public registration", async () => {
    expect((await request("/v1/organizations")).status).toBe(401);
    const signup = await request("/api/auth/sign-up/email", "POST", {
      email: "intruder@example.test",
      password: "synthetic-test-password-123",
      name: "Intruder",
    });
    expect(signup.ok).toBe(false);
  });
  it("authenticates against migrated Better Auth tables", async () => {
    const response = await request("/api/auth/sign-in/email", "POST", {
      email: "owner@example.test",
      password: "synthetic-test-password-123",
    });
    expect(response.status, await response.clone().text()).toBe(200);
    cookie = response.headers
      .getSetCookie()
      .map((value) => value.split(";")[0])
      .join("; ");
    expect(cookie).toContain("session_token");
    const organizations = await (await request("/v1/organizations")).json();
    expect(organizations).toHaveLength(1);
    expect(organizations[0].id).toBe(org);
  });
  it("creates and updates projects with transactional audit entries", async () => {
    const response = await request(
      `/v1/organizations/${org}/projects`,
      "POST",
      { name: "Analytics", description: "Synthetic project", status: "active" },
    );
    expect(response.status, await response.clone().text()).toBe(201);
    project = (await response.json()).id;
    expect(
      (
        await request(`/v1/organizations/${org}/projects/${project}`, "PATCH", {
          name: "Analytics v2",
        })
      ).status,
    ).toBe(200);
    const rows = await runtime.db.query(
      "SELECT * FROM audit_logs WHERE organization_id=$1 AND resource_id=$2",
      [org, project],
    );
    expect(rows.map((r: { action: string }) => r.action).sort()).toEqual([
      "project.create",
      "project.update",
    ]);
  });
  it("rejects invalid input and cross-origin mutations", async () => {
    expect(
      (
        await request(`/v1/organizations/${org}/projects`, "POST", {
          name: "x",
          organizationId: randomUUID(),
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await request(
          `/v1/organizations/${org}/projects`,
          "POST",
          { name: "Blocked" },
          cookie,
          "https://attacker.example",
        )
      ).status,
    ).toBe(403);
    expect(
      (await request(`/v1/organizations/not-a-uuid/projects`)).status,
    ).toBe(400);
  });
  it("enforces tenant boundaries for reads, writes, audit and composite relations", async () => {
    const other = randomUUID();
    const otherProject = randomUUID();
    await runtime.db.query(
      "INSERT INTO organizations(id,name,timezone,base_currency) VALUES($1,'Other','UTC','USD')",
      [other],
    );
    await runtime.db.query(
      "INSERT INTO projects(id,organization_id,name) VALUES($1,$2,'Private')",
      [otherProject, other],
    );
    for (const path of ["projects", "teams", "audit"])
      expect((await request(`/v1/organizations/${other}/${path}`)).status).toBe(
        404,
      );
    expect(
      (
        await request(`/v1/organizations/${other}/projects`, "POST", {
          name: "Intrusion",
        })
      ).status,
    ).toBe(404);
    expect(
      (await request(`/v1/organizations/${org}/projects/${otherProject}`))
        .status,
    ).toBe(404);
    expect(
      (
        await request(
          `/v1/organizations/${org}/projects/${otherProject}`,
          "PATCH",
          { name: "Intrusion" },
        )
      ).status,
    ).toBe(404);
    const team = randomUUID();
    await runtime.db.query(
      "INSERT INTO teams(id,organization_id,name) VALUES($1,$2,'Platform')",
      [team, org],
    );
    await expect(
      runtime.db.query(
        "INSERT INTO team_projects(organization_id,team_id,project_id) VALUES($1,$2,$3)",
        [org, team, otherProject],
      ),
    ).rejects.toThrow();
  });
  it("limits engineers to explicitly granted projects and denies administrative writes", async () => {
    await runtime.db.query(
      "UPDATE memberships SET role='engineer' WHERE user_id=$1 AND organization_id=$2",
      [user, org],
    );
    expect(
      await (await request(`/v1/organizations/${org}/projects`)).json(),
    ).toEqual([]);
    expect(
      (await request(`/v1/organizations/${org}/projects/${project}`)).status,
    ).toBe(404);
    expect(
      (
        await request(`/v1/organizations/${org}/projects`, "POST", {
          name: "Forbidden",
        })
      ).status,
    ).toBe(403);
    expect((await request(`/v1/organizations/${org}/audit`)).status).toBe(403);
    await runtime.db.query(
      "INSERT INTO project_grants(organization_id,project_id,user_id) VALUES($1,$2,$3)",
      [org, project, user],
    );
    expect(
      (await request(`/v1/organizations/${org}/projects/${project}`)).status,
    ).toBe(200);
    await runtime.db.query(
      "UPDATE memberships SET role='owner' WHERE user_id=$1 AND organization_id=$2",
      [user, org],
    );
  });
  it("authorizes integration management, rejects disabled ingestion and hides source payloads", async () => {
    const response = await request(
      `/v1/organizations/${org}/integrations`,
      "POST",
      { name: "Synthetic import", provider: "synthetic", projectId: project },
    );
    expect(response.status).toBe(201);
    const connection = (await response.json()).id;
    const foreign = randomUUID();
    expect(
      (await request(`/v1/organizations/${foreign}/integrations`)).status,
    ).toBe(404);
    expect(
      (
        await request(`/v1/organizations/${org}/integrations`, "POST", {
          name: "Wrong project",
          provider: "synthetic",
          projectId: foreign,
        })
      ).status,
    ).toBe(404);
    const batch = JSON.parse(
      await readFile("examples/synthetic-event-batch.json", "utf8"),
    );
    const disabled = await request(
      `/v1/organizations/${org}/integrations/${connection}`,
      "PATCH",
      { enabled: false },
    );
    expect(disabled.status).toBe(200);
    expect(await disabled.json()).toEqual({ id: connection, enabled: false });
    expect(
      (
        await request(
          `/v1/organizations/${org}/integrations/${connection}/events`,
          "POST",
          batch,
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await request(
          `/v1/organizations/${org}/integrations/${foreign}`,
          "PATCH",
          { enabled: false },
        )
      ).status,
    ).toBe(404);
    await request(
      `/v1/organizations/${org}/integrations/${connection}`,
      "PATCH",
      { enabled: true },
    );
    const accepted = await request(
      `/v1/organizations/${org}/integrations/${connection}/events`,
      "POST",
      batch,
    );
    expect(accepted.status).toBe(201);
    expect((await accepted.json()).accepted).toBe(1);
    expect(
      (
        await (
          await request(
            `/v1/organizations/${org}/integrations/${connection}/events`,
            "POST",
            batch,
          )
        ).json()
      ).duplicates,
    ).toBe(1);
    const jobs = await (
      await request(`/v1/organizations/${org}/ingestion/jobs`)
    ).json();
    expect(jobs).toHaveLength(1);
    expect(jobs[0]).not.toHaveProperty("payload");
    expect(jobs[0]).not.toHaveProperty("credential_ciphertext");
    expect(
      (
        await request(
          `/v1/organizations/${foreign}/ingestion/jobs/${jobs[0].id}/replay`,
          "POST",
        )
      ).status,
    ).toBe(404);
    await runtime.db.query(
      "UPDATE memberships SET role='engineer' WHERE user_id=$1 AND organization_id=$2",
      [user, org],
    );
    expect(
      (await request(`/v1/organizations/${org}/integrations`)).status,
    ).toBe(403);
    expect(
      (await request(`/v1/organizations/${org}/ingestion/jobs`)).status,
    ).toBe(403);
    expect(
      (
        await request(
          `/v1/organizations/${org}/integrations/${connection}/events`,
          "POST",
          batch,
        )
      ).status,
    ).toBe(403);
    await runtime.db.query(
      "UPDATE memberships SET role='owner' WHERE user_id=$1 AND organization_id=$2",
      [user, org],
    );
    const contract = await (await request("/openapi.json")).json();
    expect(contract.paths).toHaveProperty(
      "/v1/organizations/{org}/integrations/{id}/events",
    );
  });
  it("archives projects and keeps audit history", async () => {
    const response = await request(
      `/v1/organizations/${org}/projects/${project}`,
      "DELETE",
    );
    expect(response.status).toBe(200);
    const archived = await response.json();
    expect(archived.status).toBe("archived");
    expect(archived.description).toBe("Synthetic project");
    expect(archived.name).toBe("Analytics v2");
    expect((await request("/ready")).status).toBe(200);
  });
  it("restores an authenticated encrypted backup and rejects tampering before DB writes", async () => {
    const directory = await mkdtemp(join(tmpdir(), "ei-backup-test-"));
    const path = join(directory, "backup.eib");
    const restoredName = name + "_restore";
    const restoredUrl = new URL(databaseUrl);
    restoredUrl.pathname = "/" + restoredName;
    await admin.query(`CREATE DATABASE "${restoredName}"`);
    const env = {
      ...process.env,
      DATABASE_URL: databaseUrl,
      BACKUP_KEY: randomBytes(32).toString("hex"),
    };
    try {
      await exec(process.execPath, ["scripts/backup.mjs", "backup", path], {
        env,
      });
      await exec(process.execPath, ["scripts/backup.mjs", "restore", path], {
        env: { ...env, DATABASE_URL: restoredUrl.toString() },
      });
      const restored = await createDataSource(
        restoredUrl.toString(),
      ).initialize();
      try {
        expect(await restored.showMigrations()).toBe(false);
        expect(
          await restored.query(
            "SELECT id,name,status FROM projects ORDER BY id",
          ),
        ).toEqual(
          await runtime.db.query(
            "SELECT id,name,status FROM projects ORDER BY id",
          ),
        );
        for (const table of [
          "integrations",
          "source_events",
          "outbox",
          "sync_runs",
        ]) {
          expect(
            await restored.query(`SELECT * FROM ${table} ORDER BY id`),
          ).toEqual(
            await runtime.db.query(`SELECT * FROM ${table} ORDER BY id`),
          );
        }
        expect(await restored.query("SELECT count(*) FROM audit_logs")).toEqual(
          await runtime.db.query("SELECT count(*) FROM audit_logs"),
        );
      } finally {
        await restored.destroy();
      }
      const bytes = await readFile(path);
      bytes[20] = bytes[20]! ^ 1;
      await writeFile(path, bytes);
      await expect(
        exec(process.execPath, ["scripts/backup.mjs", "restore", path], {
          env: { ...env, DATABASE_URL: restoredUrl.toString() },
        }),
      ).rejects.toThrow();
    } finally {
      await admin.query(`DROP DATABASE "${restoredName}" WITH (FORCE)`);
      await rm(directory, { recursive: true, force: true });
    }
  });
  it("revokes sessions on sign out", async () => {
    expect((await request("/api/auth/sign-out", "POST", {})).status).toBe(200);
    expect((await request("/v1/organizations")).status).toBe(401);
  });
});
it("requires secure production configuration", () => {
  expect(() =>
    loadConfig({
      DATABASE_URL: "postgres://localhost/test",
      APP_ORIGIN: "http://localhost",
      BETTER_AUTH_SECRET:
        "test-only-synthetic-secret-longer-than-32-characters",
      NODE_ENV: "production",
    }),
  ).toThrow("HTTPS");
});
