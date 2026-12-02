const mongoose = require('mongoose');

const adminLogSchema = new mongoose.Schema({
    adminId:    { type: String, required: true, index: true },
    adminEmail: { type: String, required: true },
    action:     { type: String, required: true },
    targetType: { type: String, required: true },
    targetId:   { type: String, required: true },
    targetLabel:{ type: String },
    details:    { type: String },
}, { timestamps: true });

adminLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('AdminLog', adminLogSchema);
