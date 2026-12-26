import mongoose from "mongoose";
import { env } from "../config/env.js";
import { hashPassword } from "../utils/password.js";
import connectionDb from "./connectionDb.js";
import { AdminModel } from "./models/index.js";
import { seedAdmin } from "./seedAdmin.js";

// run with `npm run admin:sync` to apply ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD to the existing admin
async function syncAdmin(): Promise<void> {
  const email = env.ADMIN_SEED_EMAIL.toLowerCase();
  const adminCount = await AdminModel.countDocuments();

  if (adminCount === 0) {
    await seedAdmin();
    return;
  }

  // with several admins, only update the one that already has this email
  const admin =
    (await AdminModel.findOne({ email })) ??
    (adminCount === 1 ? await AdminModel.findOne() : null);
  if (!admin) {
    throw new Error(
      `Found ${adminCount} admins and none uses ${email}. No account was changed.`,
    );
  }

  const previousEmail = admin.email;
  await AdminModel.updateOne(
    { _id: admin._id },
    {
      $set: { email, password: await hashPassword(env.ADMIN_SEED_PASSWORD) },
      $inc: { tokenVersion: 1 },
    },
  );

  console.log(`Admin login updated: ${previousEmail} -> ${email}`);
}

try {
  await connectionDb();
  await syncAdmin();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
