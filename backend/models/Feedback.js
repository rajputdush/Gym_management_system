const mongoose = require('mongoose');
const { Schema } = mongoose;

const FeedbackSchema = new Schema({
    memberId: { type: Schema.Types.ObjectId, ref: 'member', required: true },
    rating: { type: Number, min: 1, max: 5, required: true },
    category: {
        type: String,
        enum: ['facility', 'classes', 'trainers', 'cleanliness', 'billing', 'other'],
        default: 'facility'
    },
    comment: { type: String, trim: true },
    status: { type: String, enum: ['open', 'reviewed', 'resolved'], default: 'open' },
    notes: [{
        authorId: { type: Schema.Types.ObjectId, ref: 'user' },
        authorName: { type: String, required: true },
        authorRole: { type: String, enum: ['admin', 'trainer'], required: true },
        text: { type: String, required: true },
        createdAt: { type: Date, default: Date.now }
    }]
}, { timestamps: true });

module.exports = mongoose.model('feedback', FeedbackSchema);

