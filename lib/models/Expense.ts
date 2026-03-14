import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IExpense extends Document {
  userId: Types.ObjectId;
  amount: number;
  description: string;
  category: string;
  emoji: string;
  logMethod: "voice" | "photo" | "manual" | "quick";
  receiptUrl?: string;
  rawTranscript?: string;
  date: Date;
  createdAt: Date;
}

const ExpenseSchema = new Schema<IExpense>({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  amount: { type: Number, required: true },
  description: { type: String, required: true },
  category: { type: String, required: true },
  emoji: { type: String, default: "📦" },
  logMethod: {
    type: String,
    enum: ["voice", "photo", "manual", "quick"],
    default: "manual",
  },
  receiptUrl: { type: String },
  rawTranscript: { type: String },
  date: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now },
});

ExpenseSchema.index({ userId: 1, date: -1 });

const Expense: Model<IExpense> =
  mongoose.models.Expense ?? mongoose.model<IExpense>("Expense", ExpenseSchema);

export default Expense;
