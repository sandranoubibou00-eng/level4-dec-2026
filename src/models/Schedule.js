const mongoose = require('mongoose');

const scheduleSchema = new mongoose.Schema({
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    classroom: { type: mongoose.Schema.Types.ObjectId, ref: 'Classroom', required: true },
    instructor: { type: mongoose.Schema.Types.ObjectId, ref: 'Instructor', required: true },
    startAt: { type: Date, required: true },
    endAt: {
        type: Date,
        required: true,
        validate: {
            validator(value) {
                return !this.startAt || value > this.startAt;
            },
            message: 'endAt must be after startAt'
        }
    }
}, { timestamps: true });

module.exports = mongoose.model('Schedule', scheduleSchema);
