import { Document } from "mongoose";

export interface ICateringCompany extends Document {
  cateringCompanyName: string;
  status: string;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}
