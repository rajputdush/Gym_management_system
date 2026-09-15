const mongoose = require('mongoose');
const { Schema } = mongoose;

const EquipmentLogSchema = new Schema({
    equipmentName: { type: String, required: true, trim: true },
    lastServicedDate: { type: Date, default: Date.now },
    nextServicingDate: { type: Date },
    status: {
        type: String,
        enum: ['operational', 'servicing_required', 'under_maintenance'],
        default: 'operational'
    },
    notes: { type: String, trim: true }
}, { timestamps: true });

module.exports = mongoose.model('equipmentlog', EquipmentLogSchema);
