const mongoose = require('mongoose');

const classroomSchema = new mongoose.Schema({
    name: { type: String, required: true, unique: true, trim: true },
    capacity: { type: Number, required: true, min: 1 },
    equipment: [{ type: String, trim: true }],
    location: { type: String, trim: true }
}, { timestamps: true });

module.exports = mongoose.model('Classroom', classroomSchema);
