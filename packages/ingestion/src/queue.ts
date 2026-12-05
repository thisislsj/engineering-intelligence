import { Queue, Worker } from "bullmq";
import type { DataSource } from "@ei/database";
import type { IntegrationAdapter } from "@ei/integration-sdk";
import { leasePending, processEvent, type Delivery } from "./index.js";
export function redisConnection(url: string) {
  const parsed = new URL(url);
  if (!["redis:", "rediss:"].includes(parsed.protocol))
    throw new Error("Redis URL required");
  return {
    host: parsed.hostname,
    port: Number(parsed.port || 6379),
    username: parsed.username ? decodeURIComponent(parsed.username) : undefined,
    password: parsed.password ? decodeURIComponent(parsed.password) : undefined,
    db: Number(parsed.pathname.slice(1) || 0),
    ...(parsed.protocol === "rediss:" ? { tls: {} } : {}),
    maxRetriesPerRequest: null,
  };
}
export function createTransport(
  db: DataSource,
  url: string,
  adapters: Record<string, IntegrationAdapter>,
  name = "engineering-ingestion",
) {
  const connection = redisConnection(url);
  const queue = new Queue<Delivery, unknown, string>(name, {
    connection: {
      ...connection,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
    },
  });
  const worker = new Worker<Delivery>(
    name,
    (job) => processEvent(db, job.data, adapters),
    { connection, concurrency: 4 },
  );
  // Error handlers keep temporary transport failures from becoming uncaught exceptions. No secrets/payloads logged.
  worker.on("error", () => {});
  queue.on("error", () => {});
  async function dispatch() {
    const leased = await leasePending(db);
    for (const item of leased) {
      try {
        await queue.add("normalize", item, {
          jobId: `${item.id}-${item.generation}`,
          removeOnComplete: true,
          removeOnFail: true,
          attempts: 1,
        });
      } catch {
        await db.query(
          "UPDATE outbox SET lease_until=NULL WHERE organization_id=$1 AND id=$2 AND generation=$3",
          [item.organization_id, item.id, item.generation],
        );
        throw new Error("QUEUE_UNAVAILABLE");
      }
    }
    return leased.length;
  }
  return {
    queue,
    worker,
    dispatch,
    close: async () => {
      await worker.close();
      await queue.close();
    },
  };
}
