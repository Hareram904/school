import app from "./app";
import { env } from "./config/env";
import { prisma } from "./lib/prisma";

async function start() {
  try {
    await prisma.$connect();
    console.log("[DB] Connected to PostgreSQL via Prisma");
  } catch (err) {
    console.warn("[DB] Initial connection warning (check .env DATABASE_URL):", (err as Error).message);
  }

  app.listen(env.port, () => {
    console.log(`[Backend] School Management API running on http://localhost:${env.port}`);
  });
}

start();
