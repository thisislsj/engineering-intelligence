import { bootstrap } from "./bootstrap.js";
import {
  type DataSource,
  ProjectEntity,
  TeamEntity,
  OrganizationEntity,
} from "@ei/database";
export async function seedDemo(db: DataSource) {
  if (
    process.env.NODE_ENV === "production" ||
    process.env.ALLOW_DEMO_SEED !== "true"
  )
    throw new Error(
      "Demo seeding requires ALLOW_DEMO_SEED=true outside production",
    );
  const owner = await bootstrap(db, {
    email: process.env.OWNER_EMAIL,
    password: process.env.OWNER_PASSWORD,
    ownerName: "Demo Owner",
    name: "Demo Studio (synthetic)",
    timezone: "UTC",
    baseCurrency: "USD",
  });
  await db.transaction(async (m) => {
    await m.save(ProjectEntity, [
      {
        organizationId: owner.organizationId,
        name: "Customer portal",
        description: "A simpler home for customers and their orders.",
        status: "active",
      },
      {
        organizationId: owner.organizationId,
        name: "Developer experience",
        description: "Tools that help the team do their best work.",
        status: "active",
      },
      {
        organizationId: owner.organizationId,
        name: "Platform reliability",
        description: "Reliable foundations for every product.",
        status: "paused",
      },
    ]);
    await m.save(TeamEntity, [
      { organizationId: owner.organizationId, name: "Product engineering" },
      { organizationId: owner.organizationId, name: "Platform" },
    ]);
  });
  return db
    .getRepository(OrganizationEntity)
    .findOneByOrFail({ id: owner.organizationId });
}
