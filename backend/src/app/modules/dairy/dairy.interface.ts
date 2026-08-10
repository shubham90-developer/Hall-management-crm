import { Document } from "mongoose";

export interface IDairyList extends Document {
  dairyName: string;
  status: string;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}
