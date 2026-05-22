import { closeRedisConnection } from "../shared/infra/redis.js";
import { closeTakedownWorker, createTakedownWorker } from "../shared/infra/worker.js";

const worker = createTakedownWorker();

worker.on("ready", () => {
  console.log("[worker] Takedown worker ready");
});

worker.on("error", (error) => {
  console.error(`[worker] ${error.message}`);
});

let isShuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;

  console.log(`[worker] Shutting down (${signal})...`);

  await closeTakedownWorker();
  await closeRedisConnection();

  process.exit(0);
}

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});
