import { Document } from "mongoose";

export interface IHallType extends Document {
  hallName: string;
  status: string;
  isBooked: Boolean;
  isDeleted: boolean;
  isFullHall: boolean;
  createdAt: Date;
  updatedAt: Date;
}
