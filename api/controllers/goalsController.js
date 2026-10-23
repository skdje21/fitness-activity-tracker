const { goals, users } = require('../store');
const { validateGoal } = require('../validators');
const { badRequest, notFound } = require('../errors');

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
        let items = await goals.all();

        if (req.query.userId) {
            const uid = Number(req.query.userId);
            items = items.filter(g => g.userId === uid);
        }
        if (req.query.metric) items = items.filter(g => g.metric === req.query.metric);
        if (req.query.period) items = items.filter(g => g.period === req.query.period);

        const sort = (req.query.sort || 'id').toString();
        const dir = sort.startsWith('-') ? -1 : 1;
        const field = sort.replace(/^-/, '');
        items.sort((a, b) => (a[field] > b[field] ? 1 : a[field] < b[field] ? -1 : 0) * dir);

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
        const goal = await goals.find(req.params.id);
        if (!goal) return next(notFound('Цель'));
        res.json({ data: goal });
    } catch (err) { next(err); }
};

exports.create = async (req, res, next) => {
    try {
        const { ok, errors, value } = validateGoal(req.body);
        if (!ok) return next(badRequest('Ошибки валидации', errors));
        if (!(await ensureUser(value.userId, next))) return;

        const goal = await goals.create(value);
        res.status(201).location(`/api/v1/goals/${goal.id}`).json({ data: goal });
    } catch (err) { next(err); }
};

exports.replace = async (req, res, next) => {
    try {
        const { ok, errors, value } = validateGoal(req.body);
        if (!ok) return next(badRequest('Ошибки валидации', errors));
        if (!(await ensureUser(value.userId, next))) return;

        const updated = await goals.replace(req.params.id, value);
        if (!updated) return next(notFound('Цель'));
        res.json({ data: updated });
    } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
    try {
        if (!req.body || Object.keys(req.body).length === 0) {
            return next(badRequest('Тело запроса пустое — нечего обновлять'));
        }
        const { ok, errors, value } = validateGoal(req.body, { partial: true });
        if (!ok) return next(badRequest('Ошибки валидации', errors));
        if (!(await ensureUser(value.userId, next))) return;

        const updated = await goals.patch(req.params.id, value);
        if (!updated) return next(notFound('Цель'));
        res.json({ data: updated });
    } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
    try {
        const ok = await goals.remove(req.params.id);
        if (!ok) return next(notFound('Цель'));
        res.status(204).end();
    } catch (err) { next(err); }
};
