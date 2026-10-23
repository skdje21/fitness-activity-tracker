const { activities, users } = require('../store');
const { validateActivity } = require('../validators');
const { badRequest, notFound } = require('../errors');

// Проверка существования пользователя, на которого ссылается активность
async function ensureUser(uid, next) {
    if (uid === undefined) return true;
    const u = await users.find(uid);
    if (!u) {
        next(badRequest('Ошибки валидации', { userId: `Пользователь id=${uid} не найден` }));
        return false;
    }
    return true;
}

exports.list = async (req, res, next) => {
    try {
        let items = await activities.all();

        // Фильтры: userId, type, dateFrom, dateTo
        if (req.query.userId) {
            const uid = Number(req.query.userId);
            items = items.filter(a => a.userId === uid);
        }
        if (req.query.type) {
            items = items.filter(a => a.type === req.query.type);
        }
        if (req.query.dateFrom) items = items.filter(a => a.date >= req.query.dateFrom);
        if (req.query.dateTo)   items = items.filter(a => a.date <= req.query.dateTo);

        // Сортировка
        const sort = (req.query.sort || '-date').toString();
        const dir = sort.startsWith('-') ? -1 : 1;
        const field = sort.replace(/^-/, '');
        items.sort((a, b) => (a[field] > b[field] ? 1 : a[field] < b[field] ? -1 : 0) * dir);

        // Пагинация
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
        const total = items.length;
        const offset = (page - 1) * limit;
        const data = items.slice(offset, offset + limit);

        res.json({ data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } });
    } catch (err) { next(err); }
};

exports.getOne = async (req, res, next) => {
    try {
        const activity = await activities.find(req.params.id);
        if (!activity) return next(notFound('Активность'));
        res.json({ data: activity });
    } catch (err) { next(err); }
};

exports.create = async (req, res, next) => {
    try {
        const { ok, errors, value } = validateActivity(req.body);
        if (!ok) return next(badRequest('Ошибки валидации', errors));
        if (!(await ensureUser(value.userId, next))) return;

        const activity = await activities.create(value);
        res.status(201).location(`/api/v1/activities/${activity.id}`).json({ data: activity });
    } catch (err) { next(err); }
};

exports.replace = async (req, res, next) => {
    try {
        const { ok, errors, value } = validateActivity(req.body);
        if (!ok) return next(badRequest('Ошибки валидации', errors));
        if (!(await ensureUser(value.userId, next))) return;

        const updated = await activities.replace(req.params.id, value);
        if (!updated) return next(notFound('Активность'));
        res.json({ data: updated });
    } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
    try {
        if (!req.body || Object.keys(req.body).length === 0) {
            return next(badRequest('Тело запроса пустое — нечего обновлять'));
        }
        const { ok, errors, value } = validateActivity(req.body, { partial: true });
        if (!ok) return next(badRequest('Ошибки валидации', errors));
        if (!(await ensureUser(value.userId, next))) return;

        const updated = await activities.patch(req.params.id, value);
        if (!updated) return next(notFound('Активность'));
        res.json({ data: updated });
    } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
    try {
        const ok = await activities.remove(req.params.id);
        if (!ok) return next(notFound('Активность'));
        res.status(204).end();
    } catch (err) { next(err); }
};

// Вложенный ресурс: GET /users/:userId/activities
exports.listByUser = async (req, res, next) => {
    try {
        const uid = Number(req.params.userId);
        if (!(await users.find(uid))) return next(notFound('Пользователь'));
        const all = await activities.all();
        const data = all.filter(a => a.userId === uid);
        res.json({ data, meta: { total: data.length } });
    } catch (err) { next(err); }
};

// Сводка по пользователю: GET /users/:userId/summary
exports.summaryByUser = async (req, res, next) => {
    try {
        const uid = Number(req.params.userId);
        if (!(await users.find(uid))) return next(notFound('Пользователь'));
        const all = await activities.all();
        const list = all.filter(a => a.userId === uid);
        const summary = list.reduce((acc, a) => ({
            totalActivities: acc.totalActivities + 1,
            totalSteps: acc.totalSteps + (a.steps || 0),
            totalCalories: acc.totalCalories + (a.calories || 0),
            totalDurationMin: acc.totalDurationMin + (a.durationMin || 0),
        }), { totalActivities: 0, totalSteps: 0, totalCalories: 0, totalDurationMin: 0 });
        res.json({ data: { userId: uid, ...summary } });
    } catch (err) { next(err); }
};
