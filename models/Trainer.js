const mongoose = require('mongoose');
const { Schema } = mongoose;

const TrainerSchema = new Schema({
    userId: {
        type: Schema.Types.ObjectId,
        ref: 'user',
        required: true
    },
    specialization: [
        {   
        type: String,
        enum: ['chest', 'shoulder', 'back', 'legs']
    }
],
    gender: {
        type: String,
        enum: ['male', 'female', 'prefer not to say'],
        required: true
    },
    phone: {
        type: String,
        required: [true, "Phone number is required"],
        match: [/^\d{10}$/, "Phone number must be a 10-digit number"],
        trim: true,
    },
    experience: Number,
    joinDate: {
        type: Date,
        default: Date.now,
        immutable: true
    },
    status: {
        type: String,
        enum: ['active', 'inactive'],
        default: 'active'
    },
    assignedMembers: [
        {
        type: Schema.Types.ObjectId,
        ref: 'member'
    }
]
})

const trainer = mongoose.model('trainer', TrainerSchema);
module.exports = trainer;

