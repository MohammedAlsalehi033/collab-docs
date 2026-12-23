import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

// Neon's URL says "require"; verify-full also checks the server certificate.
const connectionString = process.env.DATABASE_URL?.replace(
  "sslmode=require",
  "sslmode=verify-full",
);

export const db = drizzle(new Pool({ connectionString }));
