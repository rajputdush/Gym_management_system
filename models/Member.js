const mongoose = require('mongoose');
const { Schema } = mongoose;

const MemberSchema = new Schema({
    userId: {
        type: Schema.Types.ObjectId,
        ref: 'user',
        required: true
    },
    phone: {
        type: String,
        required: [true, "Phone number is required"],
        match: [/^\d{10}$/, "Phone number must be a 10-digit number"],
        trim: true,
    },
    gender: {
        type: String,
        enum: ['Male', 'Female', 'Other', 'Prefer Not to Say'],
        required: true
    },
    planId: {
        type: Schema.Types.ObjectId,
        ref: 'plan',
    },
    joinDate: {
        type: Date,
        default: Date.now,
        immutable: true
    },
    expiryDate: {
        type: Date,
    },
    status: {
        type: String,
        enum: ['active', 'expired'],
        default: 'active'
    },
    assignedTrainer: [
        {
        type: Schema.Types.ObjectId,
        ref: 'trainer'
    }
]

})
const member = mongoose.model('member', MemberSchema);
module.exports = member; 