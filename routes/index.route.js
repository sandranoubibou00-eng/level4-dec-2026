const { Router } = require('express');
const router = Router();

const indexController = require('../src/controllers/index.controller');
const {
    validateObjectId,
    validateBody,
    notFound
} = require('../src/middlewares/index.middleware');

const defineCrudRoutes = (path, controller, fields) => {
    router.get(path, controller.list);
    router.post(path, validateBody(fields), controller.create);
    router.get(`${path}/:id`, validateObjectId(), controller.get);
    router.patch(`${path}/:id`, validateObjectId(), validateBody(fields), controller.update);
    router.delete(`${path}/:id`, validateObjectId(), controller.remove);
};

defineCrudRoutes('/courses', indexController.courses, [
    'title',
    'description',
    'category',
    'instructor',
    'durationHours',
    'maxStudents',
    'status'
]);
defineCrudRoutes('/categories', indexController.categories, ['name', 'description']);
defineCrudRoutes('/classrooms', indexController.classrooms, [
    'name',
    'capacity',
    'equipment',
    'location'
]);
defineCrudRoutes('/schedules', indexController.schedules, [
    'course',
    'classroom',
    'instructor',
    'startAt',
    'endAt'
]);
defineCrudRoutes('/instructors', indexController.instructors, [
    'firstName',
    'lastName',
    'email',
    'phone',
    'specialties'
]);
defineCrudRoutes('/students', indexController.students, [
    'firstName',
    'lastName',
    'email',
    'phone',
    'dateOfBirth',
    'address',
    'status'
]);
defineCrudRoutes('/enrollments', indexController.enrollments, [
    'student',
    'course',
    'enrolledAt',
    'status',
    'grade'
]);

router.use(notFound);

module.exports = router;
