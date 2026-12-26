import bcrypt from "bcrypt";
import { env } from "../config/env.js";

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, env.BCRYPT_ROUNDS);
}

export function isPasswordMatch(
  password: string,
  storedPassword: string,
): Promise<boolean> {
  return bcrypt.compare(password, storedPassword);
}
