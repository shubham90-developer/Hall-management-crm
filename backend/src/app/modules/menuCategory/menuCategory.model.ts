import mongoose, { Schema } from "mongoose";
import { IMenuCategory } from "./menuCategory.interface";

const MenuCategorySchema: Schema = new Schema(
  {
    categoryName: {
      type: String,
    },
    order: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: function (doc, ret: any) {
        ret.createdAt = new Date(ret.createdAt).toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
        });
        ret.updatedAt = new Date(ret.updatedAt).toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
        });
      },
    },
  },
);

export const MenuCategory = mongoose.model<IMenuCategory>(
  "MenuCategory",
  MenuCategorySchema,
);
