import { randomBytes } from "node:crypto";
import { parseArgs } from "node:util";

import { auth } from "@/lib/auth";
import { pool } from "@/lib/db";

const MIN_PASSWORD_LENGTH = 8;

const { values } = parseArgs({
  options: {
    email: { type: "string" },
    name: { type: "string" },
    password: { type: "string" },
    admin: { type: "boolean", default: false },
  },
});

if (!(values.email && values.name)) {
  console.error(
    'Usage: bun run user:create --email ada@example.com --name "Ada Lovelace" [--admin] [--password <at least 8 characters>]'
  );
  process.exit(1);
}

const password = values.password ?? randomBytes(12).toString("base64url");
if (password.length < MIN_PASSWORD_LENGTH) {
  console.error(
    `The password needs at least ${MIN_PASSWORD_LENGTH} characters.`
  );
  process.exit(1);
}

try {
  const { user } = await auth.api.createUser({
    body: {
      email: values.email,
      name: values.name,
      password,
      role: values.admin ? "admin" : "user",
    },
  });
  console.log(`Created ${user.role} ${user.email}`);
  if (!values.password) {
    console.log(`Password: ${password}`);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
