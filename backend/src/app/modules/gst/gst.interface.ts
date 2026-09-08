import { Document } from "mongoose";

export interface IGst extends Document {
  gst: number;
  gstType: string;
  hallGst: number;
  hallGstType: string;
  createdAt: Date;
  updatedAt: Date;
}
