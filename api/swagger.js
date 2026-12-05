const swaggerJsdoc = require('swagger-jsdoc');
const path = require('path');

// glob в swagger-jsdoc ожидает прямые слэши — на Windows path.join даёт '\',
// поэтому приводим путь к POSIX-виду.
const routesGlob = path.join(__dirname, 'routes', '*.js').split(path.sep).join('/');

const options = {
    definition: {
        openapi: '3.0.3',
        info: {
            title: 'Fitness Activity Tracker API',
            version: '1.0.0',
            description: 'REST API для ПЗ2. Ресурсы: Users, Activities, Goals.',
            contact: { name: 'Р. А. Рудковский, гр. 320601' },
        },
        servers: [{ url: 'http://localhost:3000/api/v1', description: 'Local' }],
        components: {
            schemas: {
                User: {
                    type: 'object',
                    properties: {
                        id:        { type: 'integer', example: 1 },
                        name:      { type: 'string',  example: 'Р. А. Рудковский' },
                        email:     { type: 'string',  example: 'rudkovski@bsuir.by' },
                        createdAt: { type: 'string', format: 'date-time' },
                    },
                },
                UserInput: {
                    type: 'object',
                    required: ['name', 'email'],
                    properties: {
                        name:  { type: 'string', example: 'Иван Петров' },
                        email: { type: 'string', example: 'ivanov@bsuir.by' },
                    },
                },
                Activity: {
                    type: 'object',
                    properties: {
                        id:          { type: 'integer', example: 1 },
                        userId:      { type: 'integer', example: 1 },
                        date:        { type: 'string', format: 'date', example: '2026-10-21' },
                        type:        { type: 'string', enum: ['walking','running','nordic_walking','stair_climbing','other'] },
                        steps:       { type: 'integer', example: 8200 },
                        calories:    { type: 'number',  example: 420.5 },
                        durationMin: { type: 'integer', example: 45 },
                        createdAt:   { type: 'string', format: 'date-time' },
                    },
                },
                ActivityInput: {
                    type: 'object',
                    required: ['userId', 'date', 'type', 'steps', 'calories', 'durationMin'],
                    properties: {
                        userId:      { type: 'integer', example: 1 },
                        date:        { type: 'string', format: 'date', example: '2026-10-22' },
                        type:        { type: 'string', example: 'walking' },
                        steps:       { type: 'integer', example: 8200 },
                        calories:    { type: 'number', example: 420 },
                        durationMin: { type: 'integer', example: 60 },
                    },
                },
                Goal: {
                    type: 'object',
                    properties: {
                        id:        { type: 'integer', example: 1 },
                        userId:    { type: 'integer', example: 1 },
                        metric:    { type: 'string', enum: ['steps','calories','duration'] },
                        target:    { type: 'number',  example: 10000 },
                        period:    { type: 'string', enum: ['day','week','month'] },
                        startDate: { type: 'string', format: 'date' },
                        endDate:   { type: 'string', format: 'date' },
                        createdAt: { type: 'string', format: 'date-time' },
                    },
                },
                GoalInput: {
                    type: 'object',
                    required: ['userId','metric','target','period','startDate','endDate'],
                    properties: {
                        userId:    { type: 'integer', example: 1 },
                        metric:    { type: 'string',  example: 'steps' },
                        target:    { type: 'number',  example: 10000 },
                        period:    { type: 'string',  example: 'day' },
                        startDate: { type: 'string', format: 'date', example: '2026-11-01' },
                        endDate:   { type: 'string', format: 'date', example: '2026-11-30' },
                    },
                },
                Error: {
                    type: 'object',
                    properties: {
                        error: {
                            type: 'object',
                            properties: {
                                code:    { type: 'string',  example: 'VALIDATION_ERROR' },
                                message: { type: 'string',  example: 'Ошибки валидации' },
                                details: { type: 'object',  example: { email: 'Некорректный email' } },
                            },
                        },
                    },
                },
            },
        },
        tags: [
            { name: 'Users',      description: 'Пользователи' },
            { name: 'Activities', description: 'Активности (тренировки)' },
            { name: 'Goals',      description: 'Цели пользователя' },
        ],
    },
    apis: [routesGlob],
};

module.exports = swaggerJsdoc(options);
