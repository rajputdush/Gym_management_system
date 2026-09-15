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
        enum: ['male', 'female', 'prefer not to say', 'Male', 'Female', 'Other', 'Prefer Not to Say'],
        required: true
    },
    phone: {
        type: String,
        required: [true, "Phone number is required"],
        match: [/^\d{10}$/, "Phone number must be a 10-digit number"],
        trim: true,
    },
    experience: Number,
    barcode: {
        type: String,
        trim: true
    },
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
    salary: {
        type: Number,
        default: 35000
    },
    salaryStatus: {
        type: String,
        enum: ['paid', 'due'],
        default: 'due'
    },
    lastSalaryDate: {
        type: Date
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

