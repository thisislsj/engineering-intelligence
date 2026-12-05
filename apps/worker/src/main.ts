import { createServer } from "node:http";
import { createDataSource } from "@ei/database";
import { createTransport } from "@ei/ingestion";
import { SyntheticAdapter } from "@ei/integration-sdk";
import { z } from "zod";
const config = z
  .object({
    DATABASE_URL: z.url(),
    REDIS_URL: z.url(),
    WORKER_HEALTH_PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  })
  .parse(process.env);
const db = await createDataSource(config.DATABASE_URL).initialize();
if (await db.showMigrations()) {
  await db.destroy();
  throw new Error("Apply pending migrations before starting the worker");
}
const transport = createTransport(db, config.REDIS_URL, {
  synthetic: new SyntheticAdapter(),
  csv: new SyntheticAdapter(),
});
let stopping = false;
let lastDispatchAt = 0;
let dispatchFailed = false;
const health = createServer(async (req, res) => {
  if (req.url !== "/ready") {
    res.writeHead(404).end();
    return;
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      Promise.all([
        db.query("SELECT 1"),
        transport.queue.getJobCounts("wait", "active"),
      ]),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("timeout")), 2000);
      }),
    ]);
    const ready =
      !stopping && !dispatchFailed && Date.now() - lastDispatchAt < 30000;
    res
      .writeHead(ready ? 200 : 503, { "Content-Type": "application/json" })
      .end(JSON.stringify({ status: ready ? "ready" : "unavailable" }));
  } catch {
    res
      .writeHead(503, { "Content-Type": "application/json" })
      .end(JSON.stringify({ status: "unavailable" }));
  } finally {
    if (timer) clearTimeout(timer);
  }
});
health.listen(config.WORKER_HEALTH_PORT, "0.0.0.0");
async function loop() {
  while (!stopping) {
    try {
      await transport.dispatch();
      lastDispatchAt = Date.now();
      dispatchFailed = false;
    } catch {
      if (!dispatchFailed)
        console.error(
          "Ingestion transport unavailable; durable outbox retained",
        );
      dispatchFailed = true;
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}
const running = loop();
for (const signal of ["SIGTERM", "SIGINT"] as const)
  process.once(signal, () => {
    stopping = true;
    health.close();
    const deadline = setTimeout(() => process.exit(1), 8000);
    deadline.unref();
    void running
      .then(async () => {
        await transport.close();
        await db.destroy();
        clearTimeout(deadline);
      })
      .catch(() => {
        process.exitCode = 1;
      });
  });
