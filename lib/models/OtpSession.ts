import mongoose, { Schema, Document, Model } from "mongoose";

export interface IOtpSession extends Document {
  phone: string;
  code: string;
  expiresAt: Date;
  attempts: number;
}

const OtpSessionSchema = new Schema<IOtpSession>({
  phone: { type: String, required: true },
  code: { type: String, required: true },
  expiresAt: { type: Date, required: true },
  attempts: { type: Number, default: 0 },
});

OtpSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const OtpSession: Model<IOtpSession> =
  mongoose.models.OtpSession ??
  mongoose.model<IOtpSession>("OtpSession", OtpSessionSchema);

export default OtpSession;
