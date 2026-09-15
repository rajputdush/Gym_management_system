const mongoose = require('mongoose');
const { Schema } = mongoose;

const ExpenseSchema = new Schema({
    title: { type: String, required: true, trim: true },
    category: {
        type: String,
        enum: ['payroll', 'utilities', 'maintenance', 'inventory', 'other'],
        required: true
    },
    amount: { type: Number, required: true },
    date: { type: Date, default: Date.now },
    notes: { type: String, trim: true }
}, { timestamps: true });

module.exports = mongoose.model('expense', ExpenseSchema);
