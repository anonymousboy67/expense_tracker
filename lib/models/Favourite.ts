import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IFavourite extends Document {
  userId: Types.ObjectId;
  name: string;
  emoji: string;
  category: string;
  lastPrice: number;
  useCount: number;
}

const FavouriteSchema = new Schema<IFavourite>({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String, required: true },
  emoji: { type: String, required: true },
  category: { type: String, required: true },
  lastPrice: { type: Number, default: 0 },
  useCount: { type: Number, default: 0 },
});

const Favourite: Model<IFavourite> =
  mongoose.models.Favourite ??
  mongoose.model<IFavourite>("Favourite", FavouriteSchema);

export default Favourite;
