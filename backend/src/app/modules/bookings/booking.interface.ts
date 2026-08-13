import { Document, Types } from "mongoose";

export interface IHallPayment {
  receiptNo: string;
  amount: Number;
  paymentMethod: String;
  paymentDetails?: {
    chequeBankName?: string;
    chequeNo?: string;
    chequeDate?: Date;
    chequeBranch?: string;
    upiId?: string;
    upiDate?: Date;
    screenshotUrl?: string;
  };
  paidOn: Date;
}

export interface IBooking extends Document {
  bookingNo: string;
  bookingType: "Booking" | "Parcel";
  enquiry: Types.ObjectId;
  address: String;
  gstNo: String;
  hsnNo?: string;
  bookingDate: Date;
  functionDate: Date;
  functionType: Types.ObjectId;
  hall?: Types.ObjectId;
  hallType?: "Ac" | "Non-Ac";
  startTime?: Number;
  endTime?: Number;
  advance: Number;
  paymentMethod: String;
  paymentDetails?: {
    chequeBankName?: string;
    chequeNo?: string;
    chequeDate?: Date;
    chequeBranch?: string;
    upiId?: string;
    upiDate?: Date;
    screenshotUrl?: string;
  };
  status: "Confirmed" | "Pencil" | "Cancelled" | "NB";
  Muhurat: String;
  guests: Number;
  seatingArrangement: String;
  menu: { menuId: Types.ObjectId; note?: string }[];
  sweets: Types.ObjectId[];
  additional: Types.ObjectId[];
  externalItems: Types.ObjectId[];
  other: {
    id: Types.ObjectId;
    startTime: string;
    endTime: string;
    qty: number;
  }[];
  starters: Types.ObjectId[];
  chatMenu: Types.ObjectId[];
  menu_note: string;
  menuType?: "buffet" | "starters" | "chatmenu" | "customize";
  selectedBuffetId?: Types.ObjectId | null;
  totalAmount: Number;
  additionalAmount: Number;
  specialMenuAmount: Number;
  subtotalamount: Number;
  gst: Number;
  hallPayments: IHallPayment[];
  hallAmountPaid: Number;
  mealTime: string | null;
  grandTotal: Number;
  discount: Number;
  finalAmount: Number;
  pendingAmount: Number;
  hallAmount: Number;
  cgst: Number;
  sgst: Number;
  hallFinalAmount: Number;
  taxType?: "Exclusive" | "Inclusive";
  hallAmountMethod: string;
  hallPaymentDetails?: {
    chequeBankName?: string;
    chequeNo?: string;
    chequeDate?: Date;
    chequeBranch?: string;
    upiId?: string;
    upiDate?: Date;
    screenshotUrl?: string;
  };
  noOfBuffets: number;
  crockeryList: {
    name: string;
    unit: string;
    currentQty: number;
    additionalQty: number;
  }[];
}
