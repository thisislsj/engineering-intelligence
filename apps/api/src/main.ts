import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
const config = loadConfig();
const runtime = await createApp(config);
await runtime.app.listen(config.PORT, "0.0.0.0");
for (const signal of ["SIGTERM", "SIGINT"] as const)
  process.once(signal, () => {
    void runtime.close().then(() => process.exit(0));
  });
