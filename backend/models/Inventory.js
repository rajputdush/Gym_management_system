const mongoose = require('mongoose');
const { Schema } = mongoose;

const InventorySchema = new Schema({
    itemName: { type: String, required: true, trim: true },
    category: {
        type: String,
        enum: ['supplements', 'beverages', 'apparel', 'gear', 'other'],
        required: true
    },
    price: { type: Number, required: true },
    stockQuantity: { type: Number, required: true, default: 0 },
    soldCount: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('inventory', InventorySchema);
