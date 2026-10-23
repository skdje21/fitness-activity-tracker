const express = require('express');
const swaggerUi = require('swagger-ui-express');

const usersRouter      = require('./routes/users');
const activitiesRouter = require('./routes/activities');
const goalsRouter      = require('./routes/goals');
const swaggerSpec      = require('./swagger');
const { apiErrorHandler, notFound } = require('./errors');

const router = express.Router();

// Swagger UI на /api/docs
router.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customSiteTitle: 'Fitness Tracker API — ПЗ2',
}));

// JSON-спецификация
router.get('/openapi.json', (req, res) => res.json(swaggerSpec));

// Корневой маршрут API — сводка эндпоинтов
router.get('/', (req, res) => {
    res.json({
        name: 'Fitness Activity Tracker API',
        version: '1.0.0',
        docs: '/api/v1/docs',
        resources: {
            users:      '/api/v1/users',
            activities: '/api/v1/activities',
            goals:      '/api/v1/goals',
        },
    });
});

// Монтирование ресурсов
router.use('/users',      usersRouter);
router.use('/activities', activitiesRouter);
router.use('/goals',      goalsRouter);

// 404 для несуществующих API-эндпоинтов
router.use((req, res, next) => next(notFound('Эндпоинт')));

// Единый обработчик ошибок API
router.use(apiErrorHandler);

module.exports = router;
