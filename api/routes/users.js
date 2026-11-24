const express = require('express');
const ctrl = require('../controllers/usersController');
const activitiesCtrl = require('../controllers/activitiesController');
const paramId = require('../paramId');

const router = express.Router();

// Проверка числовых параметров маршрута
router.param('id', paramId);
router.param('userId', paramId);

/**
 * @openapi
 * /users:
 *   get:
 *     summary: Список пользователей
 *     tags: [Users]
 *     parameters:
 *       - { in: query, name: q,     schema: { type: string }, description: Поиск по имени/email }
 *       - { in: query, name: sort,  schema: { type: string, example: '-createdAt' } }
 *       - { in: query, name: page,  schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 20, maximum: 100 } }
 *     responses:
 *       200: { description: Список пользователей }
 *   post:
 *     summary: Создать пользователя
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/UserInput' }
 *     responses:
 *       201: { description: Создан }
 *       400: { description: Ошибка валидации }
 *
 * /users/{id}:
 *   get:
 *     summary: Получить пользователя
 *     tags: [Users]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses:
 *       200: { description: Пользователь }
 *       404: { description: Не найден }
 *   put:
 *     summary: Полное обновление пользователя
 *     tags: [Users]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/UserInput' }
 *     responses: { 200: { description: Обновлён }, 400: {description: Ошибка валидации}, 404: { description: Не найден } }
 *   patch:
 *     summary: Частичное обновление пользователя
 *     tags: [Users]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { type: object, properties: { name: {type: string}, email: {type: string} } }
 *     responses: { 200: {description: Обновлён}, 404: {description: Не найден} }
 *   delete:
 *     summary: Удалить пользователя
 *     tags: [Users]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses: { 204: {description: Удалён}, 404: {description: Не найден} }
 *
 * /users/{userId}/activities:
 *   get:
 *     summary: Активности конкретного пользователя (вложенный ресурс)
 *     tags: [Users]
 *     parameters: [{ in: path, name: userId, required: true, schema: { type: integer } }]
 *     responses: { 200: {description: Список активностей}, 404: {description: Пользователь не найден} }
 *
 * /users/{userId}/summary:
 *   get:
 *     summary: Сводка статистики по пользователю
 *     tags: [Users]
 *     parameters: [{ in: path, name: userId, required: true, schema: { type: integer } }]
 *     responses: { 200: {description: Сводка}, 404: {description: Пользователь не найден} }
 */
router.get('/',        ctrl.list);
router.post('/',       ctrl.create);
router.get('/:id',     ctrl.getOne);
router.put('/:id',     ctrl.replace);
router.patch('/:id',   ctrl.update);
router.delete('/:id',  ctrl.remove);

// Вложенные ресурсы
router.get('/:userId/activities', activitiesCtrl.listByUser);
router.get('/:userId/summary',    activitiesCtrl.summaryByUser);

module.exports = router;
