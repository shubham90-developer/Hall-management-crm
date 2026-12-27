import { Document, Types } from "mongoose";

export interface IHallPayment {
  receiptNo: string;
  amount: number;
  paymentMethod: string;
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

export interface ICateringPayment {
  receiptNo: string;
  amount: number;
  paymentMethod: string;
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
  address: string;
  gstNo: string;
  hsnNo?: string;
  bookingDate: Date;
  functionDate: Date;
  functionEndDate?: Date | null;
  functionType: Types.ObjectId;
  cateringCompany?: Types.ObjectId; // optional: which catering company this booking belongs to
  hall?: Types.ObjectId;
  hallType?: "Ac" | "Non-Ac";
  startTime?: number;
  endTime?: number;
  advance: number;
  paymentMethod: string;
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
  Muhurat: string;
  guests: number;
  seatingArrangement: string;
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
  totalAmount: number;
  additionalAmount: number;
  specialMenuAmount: number;
  subtotalamount: number;
  gst: number;
  hallPayments: IHallPayment[];
  hallAmountPaid: number;
  cateringPayments: ICateringPayment[];
  cateringAmountPaid: number;
  mealTime: string | null;
  grandTotal: number;
  discount: number;
  finalAmount: number;
  pendingAmount: number;
  hallAmount: number;
  cgst: number;
  sgst: number;
  hallFinalAmount: number;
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
  cateringPaymentDetails?: {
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
