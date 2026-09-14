const mongoose = require("mongoose");
const { Schema } = mongoose;

const PaymentSchema = new Schema(
  {
    memberId: {
      type: Schema.Types.ObjectId,
      ref: "Member",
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
    method: {
      type: String,
      enum: ["cash", "upi", "card"],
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
