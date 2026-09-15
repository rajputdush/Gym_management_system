const mongoose = require('mongoose');
const { Schema } = mongoose;

const GymClassSchema = new Schema({
    title: { type: String, required: true, trim: true },
    trainerId: { type: Schema.Types.ObjectId, ref: 'trainer' },
    assignedTrainers: [{ type: Schema.Types.ObjectId, ref: 'trainer' }],
    scheduleTime: { type: Date, required: true },
    durationMinutes: { type: Number, default: 60 },
    capacity: { type: Number, required: true, default: 15 },
    bookedMembers: [{ type: Schema.Types.ObjectId, ref: 'member' }],
    status: { type: String, enum: ['scheduled', 'completed', 'cancelled'], default: 'scheduled' },
    createdBy: {
        userId: { type: Schema.Types.ObjectId, ref: 'user' },
        name: { type: String },
        role: { type: String, enum: ['admin', 'trainer'] }
    }
}, { timestamps: true });

module.exports = mongoose.model('gymclass', GymClassSchema);

