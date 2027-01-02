import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { env } from "../../config/env.js";
import { AdminModel, PasswordResetOtpModel } from "../../db/models/index.js";
import { buildPasswordResetEmail } from "../../service/emailTemplate.js";
import { sendEmail } from "../../service/sendEmail.js";
import { disconnectAdminSockets } from "../../sockets/index.js";
import { toAdminPublic } from "../../utils/admin.js";
import {
  AppError,
  asyncHandler,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  type JwtAccessPayload,
  type JwtRefreshPayload,
} from "../../utils/index.js";
import { hashPassword, isPasswordMatch } from "../../utils/password.js";
import type {
  ForgotPasswordRequest,
  LoginRequest,
  ResetPasswordRequest,
} from "./auth.types.js";

const FORGOT_PASSWORD_MESSAGE =
  "If an account exists for that email, a password reset code has been sent.";
const MAX_RESET_CODE_ATTEMPTS = 5;

function createResetCode(): string {
  return crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
}

function getLogoutAccessToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return null;
  }

  return authHeader.slice("Bearer ".length).trim() || null;
}

function readHeader(req: Request, name: string): string | undefined {
  const value = req.headers[name];
  if (typeof value !== "string") {
    return undefined;
  }
  const token = value.trim();
  return token || undefined;
}

function getLogoutRefreshToken(req: Request): string | undefined {
  const headerToken = readHeader(req, "x-refresh-token");
  if (headerToken) {
    return headerToken;
  }

  const cookieToken = req.cookies?.refreshToken;
  return typeof cookieToken === "string" ? cookieToken : undefined;
}

const REFRESH_COOKIE = "refreshToken";

function refreshCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

function setRefreshCookie(res: Response, token: string) {
  res.cookie(REFRESH_COOKIE, token, refreshCookieOptions());
}

function createAccessToken(admin: {
  id: string;
  email: string;
  role: "admin";
  tokenVersion?: number;
}): string {
  return signAccessToken({
    sub: admin.id,
    email: admin.email,
    role: admin.role,
    tv: admin.tokenVersion ?? 0,
  });
}

// every token carries tokenVersion, so increasing it invalidates all of them
export async function invalidateAdminSessions(adminId: string): Promise<void> {
  await AdminModel.updateOne({ _id: adminId }, { $inc: { tokenVersion: 1 } });
  disconnectAdminSockets(adminId);
}

//------------------------------------------ login ------------------------------------------------
export const loginAdmin = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const input: LoginRequest = req.body;

    // get admin
    const admin = await AdminModel.findOne({
      email: input.email.toLowerCase(),
    }).select("+password");

    // check if email or password is valid
    if (!admin || !(await isPasswordMatch(input.password, admin.password))) {
      return next(new AppError("errors.auth.invalidCredentials", 401));
    }

    const refreshToken = signRefreshToken(admin.id, admin.tokenVersion ?? 0);
    setRefreshCookie(res, refreshToken);

    return res.status(200).json({
      success: true,
      data: {
        admin: toAdminPublic(admin),
        accessToken: createAccessToken(admin),
        refreshToken,
      },
    });
  },
);

function readRefreshToken(refreshToken: string): JwtRefreshPayload {
  try {
    return verifyRefreshToken(refreshToken);
  } catch (error) {
    if (error instanceof Error && error.name === "TokenExpiredError") {
      throw new AppError("errors.auth.refreshExpired", 401);
    }
    throw new AppError("errors.auth.refreshInvalid", 401);
  }
}

//------------------------------------------ refresh ------------------------------------------------
export const refreshSession = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const payload = readRefreshToken(
      readHeader(req, "x-refresh-token") ??
        (typeof req.cookies?.refreshToken === "string"
          ? req.cookies.refreshToken
          : ""),
    );

    // get admin
    const admin = await AdminModel.findById(payload.sub);
    if (!admin) {
      return next(new AppError("errors.auth.sessionExpired", 401));
    }

    // check if the session was ended by logout or a password change
    if (payload.tv !== (admin.tokenVersion ?? 0)) {
      return next(new AppError("errors.auth.refreshRevoked", 401));
    }

    const refreshToken = signRefreshToken(admin.id, admin.tokenVersion ?? 0);
    setRefreshCookie(res, refreshToken);

    return res.status(200).json({
      success: true,
      data: {
        accessToken: createAccessToken(admin),
        refreshToken,
      },
    });
  },
);

async function logoutWithAccessToken(
  accessToken: string | null,
): Promise<{ recognized: boolean; invalidated: boolean }> {
  if (!accessToken) {
    return { recognized: false, invalidated: false };
  }

  let payload: JwtAccessPayload;
  try {
    payload = verifyAccessToken(accessToken);
  } catch {
    return { recognized: false, invalidated: false };
  }

  const admin = await AdminModel.findById(payload.sub);
  if (!admin) {
    return { recognized: false, invalidated: false };
  }

  if ((payload.tv ?? 0) !== (admin.tokenVersion ?? 0)) {
    return { recognized: true, invalidated: false };
  }

  await invalidateAdminSessions(admin.id);
  return { recognized: true, invalidated: true };
}

async function logoutWithRefreshToken(refreshToken?: string): Promise<boolean> {
  if (!refreshToken) {
    return false;
  }

  let payload: JwtRefreshPayload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    return false;
  }

  const admin = await AdminModel.findById(payload.sub);
  if (!admin) {
    return false;
  }

  if (payload.tv === (admin.tokenVersion ?? 0)) {
    await invalidateAdminSessions(admin.id);
  }

  return true;
}

//------------------------------------------ logout ------------------------------------------------
export const logoutAdmin = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const refreshToken = getLogoutRefreshToken(req);
    const accessToken = getLogoutAccessToken(req);

    const accessResult = await logoutWithAccessToken(accessToken);
    const refreshLoggedOut = accessResult.invalidated
      ? true
      : await logoutWithRefreshToken(refreshToken);

    if (!accessResult.recognized && !refreshLoggedOut) {
      return next(new AppError("errors.auth.required", 401));
    }

    res.clearCookie(REFRESH_COOKIE, {
      httpOnly: true,
      sameSite: "lax",
      secure: env.NODE_ENV === "production",
      path: "/",
    });
    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  },
);

//------------------------------------------ forgot password ------------------------------------------------
export const requestPasswordReset = asyncHandler(
  async (req: Request, res: Response) => {
    const input: ForgotPasswordRequest = req.body;

    // get admin
    const admin = await AdminModel.findOne({ email: input.email.toLowerCase() });
    if (!admin) {
      return res.status(200).json({
        success: true,
        message: FORGOT_PASSWORD_MESSAGE,
      });
    }

    const code = createResetCode();
    const expiresAt = new Date(
      Date.now() + env.RESET_TOKEN_TTL_MINUTES * 60 * 1000,
    );

    // keep only the newest code for this admin
    await PasswordResetOtpModel.findOneAndUpdate(
      { adminId: admin._id },
      { codeHash: await hashPassword(code), expiresAt, attempts: 0 },
      { upsert: true, setDefaultsOnInsert: true },
    );

    const emailContent = buildPasswordResetEmail({
      name: admin.name,
      code,
      expiresInMinutes: env.RESET_TOKEN_TTL_MINUTES,
    });

    try {
      await sendEmail({
        to: admin.email,
        ...emailContent,
      });
    } catch (error) {
      await PasswordResetOtpModel.deleteOne({ adminId: admin._id });
      throw error;
    }

    return res.status(200).json({
      success: true,
      message: FORGOT_PASSWORD_MESSAGE,
    });
  },
);

//------------------------------------------ reset password ------------------------------------------------
export const resetPassword = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const input: ResetPasswordRequest = req.body;
    const code = input.otp;

    // hashed codes cannot be queried, so compare against the codes that are still active
    const activeCodes = await PasswordResetOtpModel.find({
      expiresAt: { $gt: new Date() },
    });

    let resetCode = null;
    let ambiguous = false;

    for (const candidate of activeCodes) {
      if (candidate.attempts >= MAX_RESET_CODE_ATTEMPTS) {
        await PasswordResetOtpModel.deleteOne({ _id: candidate._id });
        continue;
      }

      if (!(await isPasswordMatch(code, candidate.codeHash))) {
        continue;
      }

      if (resetCode) {
        ambiguous = true;
        break;
      }

      resetCode = candidate;
    }

    // check if the code matches one active reset
    if (!resetCode || ambiguous) {
      // a wrong code cannot name an account, so count the miss only when one code is waiting
      if (!ambiguous && activeCodes.length === 1) {
        const [onlyCode] = activeCodes;
        if (onlyCode && onlyCode.attempts < MAX_RESET_CODE_ATTEMPTS) {
          const attempts = onlyCode.attempts + 1;
          if (attempts >= MAX_RESET_CODE_ATTEMPTS) {
            await PasswordResetOtpModel.deleteOne({ _id: onlyCode._id });
          } else {
            await PasswordResetOtpModel.updateOne(
              { _id: onlyCode._id },
              { $set: { attempts } },
            );
          }
        }
      }
      return next(new AppError("errors.auth.resetTokenInvalid", 400));
    }

    const admin = await AdminModel.findById(resetCode.adminId);
    if (!admin) {
      await PasswordResetOtpModel.deleteOne({ _id: resetCode._id });
      return next(new AppError("errors.auth.resetTokenInvalid", 400));
    }

    const password = await hashPassword(input.newPassword);

    // save the new password, end other sessions, and use the code only once
    await AdminModel.updateOne(
      { _id: admin._id },
      { $set: { password }, $inc: { tokenVersion: 1 } },
    );
    await PasswordResetOtpModel.deleteOne({ _id: resetCode._id });
    disconnectAdminSockets(admin.id);

    return res.status(200).json({
      success: true,
      message: "Password has been reset successfully",
    });
  },
);
