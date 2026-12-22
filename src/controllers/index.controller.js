const Course = require('../models/Course');
const Category = require('../models/Category');
const Classroom = require('../models/Classroom');
const Instructor = require('../models/Instructor');
const Schedule = require('../models/Schedule');
const Enrollment = require('../models/Enrollment');
const Student = require('../models/Student');
const { asyncHandler } = require('../middlewares/index.middleware');

const createError = (statusCode, message) => Object.assign(new Error(message), { statusCode });

const verifyReferences = async (data, references) => {
    for (const [field, { model, label }] of Object.entries(references || {})) {
        if (data[field] === undefined || data[field] === null) {
            continue;
        }

        const exists = await model.exists({ _id: data[field] });
        if (!exists) {
            throw createError(400, `${label} does not exist`);
        }
    }
};

const createCrudController = (Model, options = {}) => {
    const populate = options.populate || [];
    const references = options.references || {};

    return {
        list: asyncHandler(async (req, res) => {
            const resources = await Model.find().populate(populate).sort({ createdAt: -1 });
            res.json(resources);
        }),

        get: asyncHandler(async (req, res) => {
            const resource = await Model.findById(req.params.id).populate(populate);
            if (!resource) {
                throw createError(404, `${Model.modelName} not found`);
            }
            res.json(resource);
        }),

        create: asyncHandler(async (req, res) => {
            await verifyReferences(req.body, references);
            if (options.beforeSave) {
                await options.beforeSave(req.body, req);
            }

            const resource = await Model.create(req.body);
            res.status(201).json(resource);
        }),

        update: asyncHandler(async (req, res) => {
            const current = await Model.findById(req.params.id);
            if (!current) {
                throw createError(404, `${Model.modelName} not found`);
            }

            await verifyReferences(req.body, references);
            if (options.beforeSave) {
                await options.beforeSave(req.body, req, current);
            }

            const resource = await Model.findByIdAndUpdate(
                req.params.id,
                req.body,
                { new: true, runValidators: true }
            ).populate(populate);
            res.json(resource);
        }),

        remove: asyncHandler(async (req, res) => {
            const resource = await Model.findById(req.params.id);
            if (!resource) {
                throw createError(404, `${Model.modelName} not found`);
            }

            if (options.beforeDelete) {
                await options.beforeDelete(resource);
            }

            await resource.deleteOne();
            res.status(204).end();
        })
    };
};

const courses = createCrudController(Course, {
    populate: ['category', 'instructor'],
    references: {
        category: { model: Category, label: 'Category' },
        instructor: { model: Instructor, label: 'Instructor' }
    },
    beforeDelete: async (course) => {
        const [hasSchedules, hasEnrollments] = await Promise.all([
            Schedule.exists({ course: course._id }),
            Enrollment.exists({ course: course._id })
        ]);
        if (hasSchedules || hasEnrollments) {
            throw createError(409, 'Cannot delete a course with schedules or enrollments');
        }
    }
});

const categories = createCrudController(Category, {
    beforeDelete: async (category) => {
        if (await Course.exists({ category: category._id })) {
            throw createError(409, 'Cannot delete a category used by a course');
        }
    }
});

const classrooms = createCrudController(Classroom, {
    beforeDelete: async (classroom) => {
        if (await Schedule.exists({ classroom: classroom._id })) {
            throw createError(409, 'Cannot delete a classroom used by a schedule');
        }
    }
});

const instructors = createCrudController(Instructor, {
    beforeDelete: async (instructor) => {
        const [hasCourses, hasSchedules] = await Promise.all([
            Course.exists({ instructor: instructor._id }),
            Schedule.exists({ instructor: instructor._id })
        ]);
        if (hasCourses || hasSchedules) {
            throw createError(409, 'Cannot delete an instructor assigned to courses or schedules');
        }
    }
});

const students = createCrudController(Student, {
    beforeDelete: async (student) => {
        if (await Enrollment.exists({ student: student._id })) {
            throw createError(409, 'Cannot delete a student with enrollments');
        }
    }
});

const enrollments = createCrudController(Enrollment, {
    references: {
        student: { model: Student, label: 'Student' },
        course: { model: Course, label: 'Course' }
    },
    populate: ['student', 'course']
});

const schedules = createCrudController(Schedule, {
    populate: ['course', 'classroom', 'instructor'],
    references: {
        course: { model: Course, label: 'Course' },
        classroom: { model: Classroom, label: 'Classroom' },
        instructor: { model: Instructor, label: 'Instructor' }
    },
    beforeSave: async (data, req, current) => {
        const schedule = {
            ...current?.toObject(),
            ...data
        };
        if (!schedule.startAt || !schedule.endAt) {
            return;
        }

        const startAt = new Date(schedule.startAt);
        const endAt = new Date(schedule.endAt);
        if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime()) || endAt <= startAt) {
            throw createError(400, 'endAt must be a valid date after startAt');
        }

        const conflictQuery = {
            startAt: { $lt: endAt },
            endAt: { $gt: startAt },
            $or: [
                { classroom: schedule.classroom },
                { instructor: schedule.instructor }
            ]
        };
        if (req.params.id) {
            conflictQuery._id = { $ne: req.params.id };
        }

        if (await Schedule.exists(conflictQuery)) {
            throw createError(409, 'The classroom or instructor already has a schedule at this time');
        }
    }
});

module.exports = {
    courses,
    categories,
    classrooms,
    schedules,
    instructors,
    students,
    enrollments
};