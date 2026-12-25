import mongoose, { Schema, type HydratedDocument, type Model } from "mongoose";

export interface IDefinition {
  category: string;
  key: string;
  label: string;
  meta: string;
  value: string | null;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type DefinitionDocument = HydratedDocument<IDefinition>;

const definitionSchema = new Schema<IDefinition>(
  {
    category: { type: String, required: true, trim: true, index: true },
    key: { type: String, required: true, unique: true, trim: true },
    label: { type: String, required: true, trim: true },
    meta: { type: String, default: "", trim: true },
    value: { type: String, default: null },
    active: { type: Boolean, default: true },
  },
  { timestamps: true, collection: "definitions" },
);

export const DefinitionModel: Model<IDefinition> =
  (mongoose.models.Definition as Model<IDefinition> | undefined) ??
  mongoose.model<IDefinition>("Definition", definitionSchema);
