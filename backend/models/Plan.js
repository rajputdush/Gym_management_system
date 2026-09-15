const mongoose = require("mongoose");
const { Schema } = mongoose;

const PlanSchema = new Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    duration: {
        type: Number,
        required: true
    },
    price: {
        type: Number,
        required: true
    },
    discountPercent: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
    },
    discountOffer: {
        type: String,
        trim: true
    },
    offerExpiryDate: {
        type: Date
    },
    discountTargetType: {
        type: String,
        enum: ['everyone', 'selected'],
        default: 'everyone'
    },
    discountTargetMembers: [
        {
            type: Schema.Types.ObjectId,
            ref: 'member'
        }
    ],
    description: {
        type: String,
        trim: true
    },
    status: {
        type: String,
        enum: ['active', 'inactive'],
        default: 'active'
    }
}, { timestamps: true });

const plan = mongoose.model('plan', PlanSchema);
module.exports = plan;