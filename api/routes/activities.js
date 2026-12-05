const express = require('express');
const ctrl = require('../controllers/activitiesController');
const paramId = require('../paramId');

const router = express.Router();
router.param('id', paramId);

/**
 * @openapi
 * /activities:
 *   get:
 *     summary: Список активностей с фильтрацией
 *     tags: [Activities]
 *     parameters:
 *       - { in: query, name: userId,   schema: { type: integer } }
 *       - { in: query, name: type,     schema: { type: string, enum: [walking, running, nordic_walking, stair_climbing, other] } }
 *       - { in: query, name: dateFrom, schema: { type: string, format: date } }
 *       - { in: query, name: dateTo,   schema: { type: string, format: date } }
 *       - { in: query, name: sort,     schema: { type: string, example: '-date' } }
 *       - { in: query, name: page,     schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit,    schema: { type: integer, default: 20 } }
 *     responses: { 200: {description: Список} }
 *   post:
 *     summary: Создать активность
 *     tags: [Activities]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/ActivityInput' }
 *     responses: { 201: {description: Создана}, 400: {description: Ошибка валидации} }
 *
 * /activities/{id}:
 *   get:
 *     summary: Получить активность
 *     tags: [Activities]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses: { 200: {description: Активность}, 404: {description: Не найдена} }
 *   put:
 *     summary: Полное обновление активности
 *     tags: [Activities]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/ActivityInput' }
 *     responses: { 200: {description: Обновлена}, 400: {description: Ошибка валидации}, 404: {description: Не найдена} }
 *   patch:
 *     summary: Частичное обновление активности
 *     tags: [Activities]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     requestBody:
 *       required: true
 *       content: { application/json: { schema: { type: object } } }
 *     responses: { 200: {description: Обновлена}, 404: {description: Не найдена} }
 *   delete:
 *     summary: Удалить активность
 *     tags: [Activities]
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
