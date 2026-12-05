import "reflect-metadata";
import { DataSource } from "typeorm";
import { entities } from "./entities.js";
import { Foundation1733270400000 } from "./migrations/1733270400000-Foundation.js";
import { Ingestion1733356800000 } from "./migrations/1733356800000-Ingestion.js";
export * from "./entities.js";
export { DataSource } from "typeorm";
export function createDataSource(url: string) {
  return new DataSource({
    type: "postgres",
    url,
    entities,
    migrations: [Foundation1733270400000, Ingestion1733356800000],
    synchronize: false,
    migrationsRun: false,
    logging: false,
    invalidWhereValuesBehavior: { null: "throw", undefined: "throw" },
  });
}
