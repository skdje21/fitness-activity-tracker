const { users, activities, goals } = require('../store');
const { validateUser } = require('../validators');
const { badRequest, notFound, ApiError } = require('../errors');

exports.list = async (req, res, next) => {
    try {
        let items = await users.all();

        // Фильтрация по поиску (q=part_of_name_or_email)
        const q = (req.query.q || '').toString().trim().toLowerCase();
        if (q) {
            items = items.filter(u =>
                u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
            );
        }

        // Сортировка (sort=name|email|-createdAt)
        const sort = (req.query.sort || 'id').toString();
        const dir = sort.startsWith('-') ? -1 : 1;
        const field = sort.replace(/^-/, '');
        items.sort((a, b) => (a[field] > b[field] ? 1 : a[field] < b[field] ? -1 : 0) * dir);

        // Пагинация (page=1, limit=20)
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
        const user = await users.find(req.params.id);
        if (!user) return next(notFound('Пользователь'));
        res.json({ data: user });
    } catch (err) { next(err); }
};

exports.create = async (req, res, next) => {
    try {
        const { ok, errors, value } = validateUser(req.body);
        if (!ok) return next(badRequest('Ошибки валидации', errors));

        const all = await users.all();
        if (all.some(u => u.email === value.email)) {
            return next(badRequest('Пользователь с таким email уже существует', { email: 'duplicate' }));
        }

        const user = await users.create(value);
        res.status(201).location(`/api/v1/users/${user.id}`).json({ data: user });
    } catch (err) { next(err); }
};

exports.replace = async (req, res, next) => {
    try {
        const { ok, errors, value } = validateUser(req.body);
        if (!ok) return next(badRequest('Ошибки валидации', errors));

        const updated = await users.replace(req.params.id, value);
        if (!updated) return next(notFound('Пользователь'));
        res.json({ data: updated });
    } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
    try {
        if (!req.body || Object.keys(req.body).length === 0) {
            return next(badRequest('Тело запроса пустое — нечего обновлять'));
        }
        const { ok, errors, value } = validateUser(req.body, { partial: true });
        if (!ok) return next(badRequest('Ошибки валидации', errors));

        const updated = await users.patch(req.params.id, value);
        if (!updated) return next(notFound('Пользователь'));
        res.json({ data: updated });
    } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        const user = await users.find(id);
        if (!user) return next(notFound('Пользователь'));

        // Ссылочная целостность: нельзя «осиротить» активности/цели пользователя.
        // По умолчанию удаление блокируется (409); ?cascade=true удаляет вместе со связанными.
        const userActs  = (await activities.all()).filter(a => a.userId === id);
        const userGoals = (await goals.all()).filter(g => g.userId === id);
        const children = userActs.length + userGoals.length;
        const cascade = req.query.cascade === 'true';

        if (children > 0 && !cascade) {
            return next(new ApiError(409, 'CONFLICT',
                'Нельзя удалить пользователя: есть связанные записи. Добавьте ?cascade=true, чтобы удалить вместе со связанными.',
                { activities: userActs.length, goals: userGoals.length }));
        }
        if (cascade) {
            for (const a of userActs)  await activities.remove(a.id);
            for (const g of userGoals) await goals.remove(g.id);
        }

        await users.remove(id);
        res.status(204).end();
    } catch (err) { next(err); }
};
