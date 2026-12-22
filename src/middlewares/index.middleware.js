const mongoose = require('mongoose');

const validateObjectId = (parameterName = 'id') => (req, res, next) => {
    if (!mongoose.isValidObjectId(req.params[parameterName])) {
        return res.status(400).json({ error: `Invalid ${parameterName}` });
    }

    next();
};

const validateBody = (allowedFields) => (req, res, next) => {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
        return res.status(400).json({ error: 'Request body must be a JSON object' });
    }

    const unknownFields = Object.keys(req.body).filter((field) => !allowedFields.includes(field));
    if (unknownFields.length > 0) {
        return res.status(400).json({
            error: 'Unknown field(s)',
            fields: unknownFields
        });
    }

    if (Object.keys(req.body).length === 0) {
        return res.status(400).json({ error: 'Request body must not be empty' });
    }

    next();
};

const asyncHandler = (handler) => (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
};

const notFound = (req, res) => {
    res.status(404).json({ error: 'Resource not found' });
};

const errorHandler = (err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    let status = err.statusCode || err.status || 500;
    let message = err.message || 'Internal server error';

    if (err.name === 'ValidationError' || err.name === 'CastError') {
        status = 400;
    } else if (err.code === 11000) {
        status = 409;
        message = 'A resource with this unique value already exists';
    }

    if (status >= 500) {
        console.error(err);
        message = 'Internal server error';
    }

    res.status(status).json({ error: message });
};

module.exports = {
    validateObjectId,
    validateBody,
    asyncHandler,
    notFound,
    errorHandler
};