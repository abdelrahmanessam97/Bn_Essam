import { env } from "../config/env.js";
import { hashPassword } from "../utils/password.js";
import { AdminModel } from "./models/index.js";

export async function seedAdmin(): Promise<void> {
  const existingCount = await AdminModel.countDocuments();
  if (existingCount > 0) {
    return;
  }

  await AdminModel.create({
    name: "Admin",
    email: env.ADMIN_SEED_EMAIL.toLowerCase(),
    password: await hashPassword(env.ADMIN_SEED_PASSWORD),
    role: "admin",
  });

  console.log(`Seeded initial admin account: ${env.ADMIN_SEED_EMAIL}`);
}
