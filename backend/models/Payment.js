const mongoose = require("mongoose");
const { Schema } = mongoose;

const PaymentSchema = new Schema(
  {
    memberId: {
      type: Schema.Types.ObjectId,
      ref: "member",
      required: true
    },
    planId:{
        type:Schema.Types.ObjectId,
        ref:'plan',
        required:true
    },
    amount:{
      type: Number,
      required: true
    },
    originalPrice: {
      type: Number
    },
    discountPercent: {
      type: Number,
      default: 0
    },
    isDiscounted: {
      type: Boolean,
      default: false
    },
    savingsAmount: {
      type: Number,
      default: 0
    },
    method: {
      type: String,
      enum: ["cash", "upi", "card", "online", "netbanking"],
      required: true
    },
    status: {
      type: String,
      enum: ["paid", "pending"],
      default: "paid"
    }
  },
  { timestamps: true }
);

const Payment = mongoose.model("Payment", PaymentSchema);
module.exports = Payment;
