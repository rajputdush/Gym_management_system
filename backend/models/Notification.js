const mongoose = require("mongoose");
const { Schema } = mongoose;

const NotificationSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "user",
    },
    type: {
      type: String,
      enum: ["claim_discount", "claim_standard", "general"],
      default: "general"
    },
    title: {
      type: String,
      required: true
    },
    message: {
      type: String,
      required: true
    },
    read: {
      type: Boolean,
      default: false
    },
    meta: {
      planName: String,
      amount: Number,
      originalPrice: Number,
      savingsAmount: Number,
      discountPercent: Number,
      memberName: String
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Notification", NotificationSchema);
