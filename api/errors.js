// Единый формат ошибок REST API.
// Пример ответа: { error: { code: "VALIDATION_ERROR", message: "...", details: {...} } }

class ApiError extends Error {
    constructor(status, code, message, details) {
        super(message);
        this.status = status;
        this.code = code;
        this.details = details;
    }
}

const badRequest   = (message, details) => new ApiError(400, 'VALIDATION_ERROR', message, details);
const notFound     = (resource)        => new ApiError(404, 'NOT_FOUND', `${resource} не найден`);
const unauthorized = ()                => new ApiError(401, 'UNAUTHORIZED', 'Требуется авторизация');

// Middleware обработки ошибок REST API (должен быть последним в цепочке /api/*)
function apiErrorHandler(err, req, res, next) {
    if (err instanceof ApiError) {
        return res.status(err.status).json({
            error: {
                code: err.code,
                message: err.message,
                ...(err.details && { details: err.details }),
            },
        });
    }

    // Ошибки уровня Sequelize/БД — это, как правило, ошибки клиента, а не сбой:
    // переводим их в корректные коды состояния, а не в 500.
    switch (err.name) {
        case 'SequelizeUniqueConstraintError': {
            const details = {};
            (err.errors || []).forEach(e => { details[e.path] = 'значение уже используется'; });
            return res.status(409).json({
                error: { code: 'CONFLICT', message: 'Нарушено ограничение уникальности', details },
            });
        }
        case 'SequelizeForeignKeyConstraintError':
            return res.status(409).json({
                error: { code: 'CONFLICT', message: 'Ссылка на несуществующий или используемый связанный ресурс' },
            });
        case 'SequelizeValidationError': {
            const details = {};
            (err.errors || []).forEach(e => { details[e.path] = e.message; });
            return res.status(400).json({
                error: { code: 'VALIDATION_ERROR', message: 'Ошибки валидации', details },
            });
        }
        case 'SequelizeDatabaseError':
            // неверный тип/формат данных (например, нечисловой id или переполнение)
            return res.status(400).json({
                error: { code: 'BAD_REQUEST', message: 'Некорректные данные запроса' },
            });
    }

    console.error('[API 500]', err.stack);
    res.status(500).json({
        error: { code: 'INTERNAL_ERROR', message: err.message || 'Внутренняя ошибка сервера' },
    });
}

module.exports = { ApiError, badRequest, notFound, unauthorized, apiErrorHandler };
