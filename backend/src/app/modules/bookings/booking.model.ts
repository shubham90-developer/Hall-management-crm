import mongoose, { Schema } from "mongoose";
import { IBooking } from "./booking.interface";

const CounterSchema = new Schema({
  name: { type: String, required: true, unique: true },
  seq: { type: Number, default: 0 },
});
export const Counter = mongoose.model("BookingCounter", CounterSchema);

const BookingSchema = new Schema<IBooking>(
  {
    bookingNo: { type: String, unique: true },
    bookingType: {
      type: String,
      enum: ["Booking", "Parcel"],
      default: "Booking",
    },
    enquiry: {
      type: Schema.Types.ObjectId,
      ref: "Enquiry",
      required: true,
    },
    address: {
      type: String,
      required: true,
    },
    gstNo: {
      type: String,
      default: null,
    },
    hsnNo: {
      type: String,
      default: "",
    },
    bookingDate: {
      type: Date,
      default: Date.now,
    },
    functionDate: {
      type: Date,
      required: true,
    },
    functionEndDate: {
      type: Date,
    },
    functionType: {
      type: Schema.Types.ObjectId,
      ref: "FunctionType",
      required: true,
    },
    cateringCompany: {
      type: Schema.Types.ObjectId,
      ref: "CateringCompany",
    },
    hall: {
      type: Schema.Types.ObjectId,
      ref: "HallType",
    },
    hallType: {
      type: String,
      enum: ["Ac", "Non-Ac"],
    },
    startTime: {
      type: Number,
    },
    endTime: {
      type: Number,
    },
    advance: {
      type: Number,
      default: 0,
    },
    paymentMethod: {
      type: String,
      required: true,
    },
    paymentDetails: {
      chequeBankName: { type: String, default: "" },
      chequeNo: { type: String, default: "" },
      chequeDate: { type: Date, default: null },
      chequeBranch: { type: String, default: "" },
      upiId: { type: String, default: "" },
      upiDate: { type: Date, default: null },
      screenshotUrl: { type: String, default: "" },
    },
    status: {
      type: String,
      enum: ["Confirmed", "Pencil", "Cancelled", "NB"],
      default: "Confirmed",
    },
    Muhurat: {
      type: String,
      default: null,
    },
    guests: {
      type: Number,
      default: 0,
    },
    seatingArrangement: {
      type: String,
      default: null,
    },
    menu: [
      {
        menuId: {
          type: Schema.Types.ObjectId,
          ref: "MenuList",
          required: true,
        },
        note: {
          type: String,
          default: "",
        },
      },
    ],
    sweets: [
      {
        type: Schema.Types.ObjectId,
        ref: "SweetMenu",
      },
    ],
    additional: [
      {
        type: Schema.Types.ObjectId,
        ref: "OtherMenu",
      },
    ],
    starters: [
      {
        type: Schema.Types.ObjectId,
        ref: "StartersMenu",
      },
    ],
    chatMenu: [
      {
        type: Schema.Types.ObjectId,
        ref: "ChatMenu",
      },
    ],
    menu_note: {
      type: String,
    },
    menuType: {
      type: String,
      enum: ["buffet", "starters", "chatmenu", "customize"],
      default: "buffet",
    },
    selectedBuffetId: {
      type: Schema.Types.ObjectId,
      ref: "BuffetName",
      default: null,
    },
    specialMenuAmount: {
      type: Number,
      default: 0,
    },
    externalItems: [
      {
        type: Schema.Types.ObjectId,
        ref: "ExternalItems",
      },
    ],
    other: [
      {
        id: { type: Schema.Types.ObjectId, ref: "OtherList" },
        startTime: { type: String, default: "" },
        endTime: { type: String, default: "" },
        qty: { type: Number, default: 1 },
      },
    ],
    totalAmount: {
      type: Number,
      default: 0,
    },
    additionalAmount: {
      type: Number,
      default: 0,
    },
    mealTime: {
      type: String,
      default: null,
    },
    subtotalamount: {
      type: Number,
      default: 0,
    },
    gst: {
      type: Number,
      default: 0,
    },

    grandTotal: {
      type: Number,
      default: 0,
    },
    discount: {
      type: Number,
      default: 0,
    },
    finalAmount: {
      type: Number,
      default: 0,
    },
    pendingAmount: {
      type: Number,
      default: 0,
    },
    hallAmount: { type: Number, default: 0 },
    hallAmountPaid: { type: Number, default: 0 },
    cateringAmountPaid: { type: Number, default: 0 },
    cateringPayments: [
      {
        receiptNo: { type: String, required: true },
        amount: { type: Number, required: true },
        paymentMethod: { type: String, required: true },
        paymentDetails: {
          chequeBankName: { type: String, default: "" },
          chequeNo: { type: String, default: "" },
          chequeDate: { type: Date, default: null },
          chequeBranch: { type: String, default: "" },
          upiId: { type: String, default: "" },
          upiDate: { type: Date, default: null },
          screenshotUrl: { type: String, default: "" },
        },
        paidOn: { type: Date, default: Date.now },
      },
    ],
    hallPayments: [
      {
        receiptNo: { type: String, required: true },
        amount: { type: Number, required: true },
        paymentMethod: { type: String, required: true },
        paymentDetails: {
          chequeBankName: { type: String, default: "" },
          chequeNo: { type: String, default: "" },
          chequeDate: { type: Date, default: null },
          chequeBranch: { type: String, default: "" },
          upiId: { type: String, default: "" },
          upiDate: { type: Date, default: null },
          screenshotUrl: { type: String, default: "" },
        },
        paidOn: { type: Date, default: Date.now },
      },
    ],
    hallAmountMethod: { type: String, default: "Cash" },
    hallPaymentDetails: {
      chequeBankName: { type: String, default: "" },
      chequeNo: { type: String, default: "" },
      chequeDate: { type: Date, default: null },
      chequeBranch: { type: String, default: "" },
      upiId: { type: String, default: "" },
      upiDate: { type: Date, default: null },
      screenshotUrl: { type: String, default: "" },
    },
    cateringPaymentDetails: {
      chequeBankName: { type: String, default: "" },
      chequeNo: { type: String, default: "" },
      chequeDate: { type: Date, default: null },
      chequeBranch: { type: String, default: "" },
      upiId: { type: String, default: "" },
      upiDate: { type: Date, default: null },
      screenshotUrl: { type: String, default: "" },
    },
    cgst: { type: Number, default: 0 },
    sgst: { type: Number, default: 0 },
    hallFinalAmount: { type: Number, default: 0 },
    taxType: {
      type: String,
      enum: ["Exclusive", "Inclusive"],
      default: "Exclusive",
    },
    noOfBuffets: { type: Number, default: 0 },
    crockeryList: [
      {
        name: { type: String, required: true },
        unit: { type: String, default: "" },
        currentQty: { type: Number, default: 0 },
        additionalQty: { type: Number, default: 0 },
        _id: false,
      },
    ],
  },
  {
    timestamps: true,
  },
);

const Booking = mongoose.model<IBooking>("Booking", BookingSchema);

export default Booking;
