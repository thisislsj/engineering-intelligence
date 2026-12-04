import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { z } from "zod";
import {
  type DataSource,
  OrganizationEntity,
  MembershipEntity,
  AuditEntity,
} from "@ei/database";
import { OrganizationInput } from "@ei/contracts";
const inputSchema = OrganizationInput.extend({
  email: z.email().transform((v) => v.toLowerCase()),
  password: z.string().min(12).max(128),
  ownerName: z.string().min(2).max(100),
});
export async function bootstrap(db: DataSource, input: unknown) {
  const value = inputSchema.parse(input);
  const password = await hashPassword(value.password);
  return db.transaction(async (manager) => {
    await manager.query("SELECT pg_advisory_xact_lock(192837465)");
    const existing = await manager.query(
      "SELECT id FROM organizations LIMIT 1",
    );
    if (existing.length) throw new Error("Instance is already initialized");
    const userId = randomUUID();
    await manager.query(
      "INSERT INTO auth_user(id,name,email) VALUES($1,$2,$3)",
      [userId, value.ownerName, value.email],
    );
    await manager.query(
      'INSERT INTO auth_account(id,"accountId","providerId","userId",password) VALUES($1,$2,$3,$4,$5)',
      [randomUUID(), userId, "credential", userId, password],
    );
    const org = await manager.save(OrganizationEntity, {
      name: value.name,
      timezone: value.timezone,
      baseCurrency: value.baseCurrency,
    });
    await manager.save(MembershipEntity, {
      organizationId: org.id,
      userId,
      role: "owner",
    });
    await manager.save(AuditEntity, {
      organizationId: org.id,
      actorId: userId,
      action: "organization.bootstrap",
      resourceId: org.id,
    });
    return { organizationId: org.id, userId };
  });
}
