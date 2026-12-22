const express = require('express');
const mongoose = require('mongoose');
const { existsSync } = require('node:fs');
const { errorHandler } = require('./src/middlewares/index.middleware');

if (existsSync('.env')) {
    process.loadEnvFile('.env');
}

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/test1-sep-2024';

app.use(express.json());

const indexRoute = require('./routes/index.route');
app.use('/api', indexRoute);
app.use(errorHandler);
app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
});

mongoose.connect(MONGO_URI)
    .then(() => {
        app.listen(PORT, () => {
            console.log(`Application listening on http://localhost:${PORT}`);
        });
    })
    .catch((err) => {
        console.error('MongoDB connection failed:', err.message);
        process.exit(1);
    });
