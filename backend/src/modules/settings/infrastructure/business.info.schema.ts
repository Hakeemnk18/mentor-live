import { Schema, model, Document } from "mongoose";

export interface IBusinessInfo extends Document {
  /** Always "business": there is only one business-info record */
  key: string;
  businessName: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  address: string | null;
}

export const BUSINESS_INFO_KEY = "business";

const businessInfoSchema = new Schema<IBusinessInfo>(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: BUSINESS_INFO_KEY,
    },
    businessName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    whatsappNumber: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    address: { type: String, trim: true, default: null },
  },
  {
    timestamps: true,
  },
);

export const BusinessInfoModel = model<IBusinessInfo>(
  "BusinessInfo",
  businessInfoSchema,
);
