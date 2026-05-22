import { Redis } from "ioredis";
import { env } from "../config/env.js";

let connection: Redis | null = null;

export function getRedisConnection(): Redis {
  connection ??= new Redis({
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    maxRetriesPerRequest: null,
  });

  return connection;
}

export async function closeRedisConnection(): Promise<void> {
  if (connection) {
    await connection.quit();
    connection = null;
  }
}
