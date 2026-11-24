const express = require('express');
const ctrl = require('../controllers/goalsController');
const paramId = require('../paramId');

const router = express.Router();
router.param('id', paramId);

/**
 * @openapi
 * /goals:
 *   get:
 *     summary: Список целей
 *     tags: [Goals]
 *     parameters:
 *       - { in: query, name: userId, schema: { type: integer } }
 *       - { in: query, name: metric, schema: { type: string, enum: [steps, calories, duration] } }
 *       - { in: query, name: period, schema: { type: string, enum: [day, week, month] } }
 *       - { in: query, name: page,   schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit,  schema: { type: integer, default: 20 } }
 *     responses: { 200: {description: Список целей} }
 *   post:
 *     summary: Создать цель
 *     tags: [Goals]
 *     requestBody:
 *       required: true
 *       content: { application/json: { schema: { $ref: '#/components/schemas/GoalInput' } } }
 *     responses: { 201: {description: Создана}, 400: {description: Ошибка валидации} }
 *
 * /goals/{id}:
 *   get:
 *     summary: Получить цель
 *     tags: [Goals]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses: { 200: {description: Цель}, 404: {description: Не найдена} }
 *   put:
 *     summary: Полное обновление цели
 *     tags: [Goals]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     requestBody:
 *       required: true
 *       content: { application/json: { schema: { $ref: '#/components/schemas/GoalInput' } } }
 *     responses: { 200: {description: Обновлена}, 400: {description: Ошибка валидации}, 404: {description: Не найдена} }
 *   patch:
 *     summary: Частичное обновление цели
 *     tags: [Goals]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     requestBody:
 *       required: true
 *       content: { application/json: { schema: { type: object } } }
 *     responses: { 200: {description: Обновлена}, 404: {description: Не найдена} }
 *   delete:
 *     summary: Удалить цель
 *     tags: [Goals]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses: { 204: {description: Удалена}, 404: {description: Не найдена} }
 */
router.get('/',       ctrl.list);
router.post('/',      ctrl.create);
router.get('/:id',    ctrl.getOne);
router.put('/:id',    ctrl.replace);
router.patch('/:id',  ctrl.update);
router.delete('/:id', ctrl.remove);

module.exports = router;
