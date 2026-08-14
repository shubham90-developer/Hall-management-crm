import { Document, Types } from "mongoose";

export interface IChatMenu extends Document {
  categoryName: Types.ObjectId;
  itemName: string;
  price: string;
  itemImage?: string;
  status: string;
  isDeleted: boolean;
}
