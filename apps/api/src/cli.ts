import { createDataSource } from "@ei/database";
import { bootstrap } from "./bootstrap.js";
import { seedDemo } from "./demo.js";
const url = process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL or MIGRATION_DATABASE_URL is required");
const db = await createDataSource(url).initialize();
try {
  if (process.argv[2] === "migrate") {
    await db.runMigrations();
    console.log("Migrations applied");
  } else if (process.argv[2] === "bootstrap") {
    console.log(
      await bootstrap(db, {
        email: process.env.OWNER_EMAIL,
        password: process.env.OWNER_PASSWORD,
        ownerName: process.env.OWNER_NAME,
        name: process.env.ORGANIZATION_NAME,
        timezone: process.env.ORGANIZATION_TIMEZONE ?? "UTC",
        baseCurrency: process.env.ORGANIZATION_CURRENCY ?? "USD",
      }),
    );
  } else if (process.argv[2] === "demo") {
    console.log(await seedDemo(db));
  } else throw new Error("Expected migrate, bootstrap or demo");
} finally {
  await db.destroy();
}
