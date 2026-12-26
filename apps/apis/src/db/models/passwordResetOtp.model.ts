import mongoose, {
  Schema,
  type HydratedDocument,
  type Model,
  type Types,
} from "mongoose";

export interface IPasswordResetOtp {
  adminId: Types.ObjectId;
  codeHash: string;
  expiresAt: Date;
  attempts: number;
  createdAt: Date;
  updatedAt: Date;
}

export type PasswordResetOtpDocument = HydratedDocument<IPasswordResetOtp>;

const passwordResetOtpSchema = new Schema<IPasswordResetOtp>(
  {
    adminId: {
      type: Schema.Types.ObjectId,
      ref: "Admin",
      required: [true, "errors.validation.required"],
      unique: true,
    },
    codeHash: {
      type: String,
      required: [true, "errors.validation.required"],
    },
    expiresAt: {
      type: Date,
      required: [true, "errors.validation.required"],
    },
    attempts: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

// MongoDB removes the code after it expires
passwordResetOtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const PasswordResetOtpModel: Model<IPasswordResetOtp> =
  (mongoose.models.PasswordResetOtp as Model<IPasswordResetOtp> | undefined) ??
  mongoose.model<IPasswordResetOtp>("PasswordResetOtp", passwordResetOtpSchema);
