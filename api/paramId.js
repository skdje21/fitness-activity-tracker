// Проверка числового параметра маршрута (:id, :userId).
// Если id не целое положительное число (например, /users/abc или огромное
// значение) — отдаём чистый 400, а не падаем на уровне SQL-запроса.
const { badRequest } = require('./errors');
const { isValidId } = require('./validators');

module.exports = function paramId(req, res, next, raw) {
    const n = Number(raw);
    if (!isValidId(n)) {
        return next(badRequest('Некорректный идентификатор в URL', { id: 'ожидается целое положительное число' }));
    }
    next();
};
