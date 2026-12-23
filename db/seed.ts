import { hashPassword } from "../lib/password.ts";
import { demoPassword, demoUsers } from "./demo-users.ts";
import { db } from "./index.ts";
import { users } from "./schema.ts";

for (const user of demoUsers) {
  await db
    .insert(users)
    .values({ ...user, password: await hashPassword(demoPassword) })
    .onConflictDoNothing();
}

console.log("Demo users are ready.");
await db.$client.end();
