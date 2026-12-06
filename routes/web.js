const express = require('express');
const { PzActivity } = require('../models/pzActivity');
const requireAuth = require('../middleware/requireAuth');
const requireAdmin = require('../middleware/requireAdmin');
const logGuard = require('../middleware/logGuard');
const rules = require('../config/validation.json');

const router = express.Router();

// Адрес главной страницы с сохранением текущей роли
const home = (res) => '/' + (res.locals.authQuery || '');

// Разбор и проверка данных формы активности.
// Возвращает values (для повторного показа формы), errors и приведённые данные.
function validateActivityForm(body) {
    const date = (body.date || '').trim();
    const stepsRaw = (body.steps || '').toString().trim();
    const caloriesRaw = (body.calories || '').toString().trim();
    const values = { date, steps: stepsRaw, calories: caloriesRaw };
    const errors = {};

    if (!date) {
        errors.date = 'Укажите дату';
    } else if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
        // формат строго ГГГГ-ММ-ДД (ровно 4 цифры года) и реальная дата
        errors.date = 'Некорректная дата';
    } else {
        // Сравниваем строки YYYY-MM-DD (лексикографически = хронологически),
        // чтобы избежать расхождений из-за часового пояса.
        const todayStr = new Date().toLocaleDateString('en-CA');
        if (date < rules.date.min) {
            errors.date = `Дата не раньше ${rules.date.min}`;
        } else if (date > todayStr) {
            errors.date = 'Дата не может быть в будущем';
        }
    }

    if (!stepsRaw) {
        errors.steps = 'Введите количество шагов';
    } else if (stepsRaw.length > rules.steps.maxLength) {
        errors.steps = `Максимум ${rules.steps.maxLength} цифр`;
    } else {
        const steps = Number(stepsRaw);
        if (!Number.isInteger(steps)) errors.steps = 'Должно быть целым числом';
        else if (steps < rules.steps.min) errors.steps = `Минимум ${rules.steps.min}`;
        else if (steps > rules.steps.max) errors.steps = `Максимум ${rules.steps.max.toLocaleString('ru-RU')}`;
    }

    if (!caloriesRaw) {
        errors.calories = 'Введите количество калорий';
    } else if (caloriesRaw.length > rules.calories.maxLength) {
        errors.calories = `Максимум ${rules.calories.maxLength} цифр`;
    } else {
        const calories = Number(caloriesRaw);
        if (!Number.isFinite(calories)) errors.calories = 'Должно быть числом';
        else if (calories < rules.calories.min) errors.calories = `Минимум ${rules.calories.min}`;
        else if (calories > rules.calories.max) errors.calories = `Максимум ${rules.calories.max.toLocaleString('ru-RU')}`;
    }

    return {
        values,
        errors,
        ok: Object.keys(errors).length === 0,
        data: { date, steps: Number(stepsRaw), calories: Number(caloriesRaw) },
    };
}

// Разбор идентификатора из адреса: null, если формат неверный.
// Отличать «неверный id» от «записи нет» важно: первое — 404, второе — 410.
function parseId(rawId) {
    const id = Number(rawId);
    return Number.isInteger(id) && id > 0 ? id : null;
}

// Версия записи для оптимистической блокировки (отметка последнего изменения)
const versionOf = (row) => (row.updatedAt ? new Date(row.updatedAt).toISOString() : '');

// GET / — главная: список активностей из БД
router.get('/', async (req, res, next) => {
    try {
        const activities = await PzActivity.findAll({ order: [['id', 'ASC']] });
        res.render('index', { title: 'Список активностей', activities });
    } catch (err) {
        next(err);
    }
});

// GET /login — страница для неавторизованных
router.get('/login', (req, res) => {
    res.render('login', { title: 'Вход' });
});

// GET /add — форма добавления (доступна пользователю и администратору)
router.get('/add', requireAuth, (req, res) => {
    // Значения в адресе — пользователь пришёл со страницы удалённой записи
    // и переносит сюда данные, которые вводил при редактировании.
    const isDraft = ['date', 'steps', 'calories'].some((k) => k in req.query);
    const pick = (k) => (k in req.query ? String(req.query[k]).slice(0, 20) : '');

    res.render('add', {
        title: 'Добавить активность',
        notice: isDraft
            ? 'Подставлены данные, которые вы вводили при редактировании удалённой записи. Проверьте их и сохраните как новую активность.'
            : null,
        errors: null,
        values: isDraft ? { date: pick('date'), steps: pick('steps'), calories: pick('calories') } : null,
    });
});

// POST /add — создание записи
router.post('/add', requireAuth, logGuard, async (req, res, next) => {
    try {
        const { ok, errors, values, data } = validateActivityForm(req.body);
        if (!ok) {
            return res.status(400).render('add', { title: 'Добавить активность', notice: null, errors, values });
        }
        await PzActivity.create(data);
        res.redirect(home(res));
    } catch (err) {
        next(err);
    }
});

// GET /edit/:id — форма редактирования записи
router.get('/edit/:id', requireAuth, async (req, res, next) => {
    try {
        const id = parseId(req.params.id);
        if (id === null) return next();                 // некорректный id — 404

        const activity = await PzActivity.findByPk(id);
        if (!activity) return next();                   // не найдено — 404

        const allIds = (await PzActivity.findAll({ attributes: ['id'], order: [['id', 'ASC']] })).map(r => r.id);
        const rowNum = allIds.indexOf(id) + 1;

        // Если в адресе переданы значения — пользователь вернулся со страницы
        // конфликта и продолжает правку: подставляем введённое им ранее,
        // но версию берём актуальную, чтобы сохранение теперь прошло.
        const isDraft = ['date', 'steps', 'calories'].some((k) => k in req.query);
        const pick = (k, fallback) =>
            (k in req.query ? String(req.query[k]).slice(0, 20) : fallback);

        res.render('edit', {
            title: `Редактирование записи №${rowNum}`,
            id: activity.id,
            rowNum,
            // скрытое поле формы: на момент открытия запись была в этой версии
            version: versionOf(activity),
            notice: isDraft
                ? 'Подставлены значения, которые вы вводили ранее. Запись успела измениться — проверьте их перед сохранением.'
                : null,
            errors: null,
            values: {
                date: pick('date', activity.date),
                steps: pick('steps', activity.steps),
                calories: pick('calories', activity.calories),
            },
        });
    } catch (err) {
        next(err);
    }
});

// POST /edit/:id — сохранение изменений
router.post('/edit/:id', requireAuth, logGuard, async (req, res, next) => {
    try {
        const id = parseId(req.params.id);
        if (id === null) return next();                 // некорректный id — 404

        const version = (req.body.version || '').toString();
        const allIds = (await PzActivity.findAll({ attributes: ['id'], order: [['id', 'ASC']] })).map(r => r.id);
        const rowNum = allIds.indexOf(id) + 1;
        const { ok, errors, values, data } = validateActivityForm(req.body);
        if (!ok) {
            return res.status(400).render('edit', {
                title: 'Редактирование записи', id, rowNum, version, notice: null, errors, values,
            });
        }

        const activity = await PzActivity.findByPk(id);
        // Запись могли удалить (например, администратором), пока пользователь
        // заполнял форму. Сообщаем об этом явно, а не падаем с ошибкой.
        if (!activity) {
            // Данные пользователя не теряем: предлагаем сохранить их как новую запись
            const params = new URLSearchParams();
            if (req.query.auth) params.set('auth', String(req.query.auth));
            params.set('date', values.date);
            params.set('steps', values.steps);
            params.set('calories', values.calories);

            return res.status(410).render('gone', {
                title: 'Запись удалена',
                message: 'Эта запись была удалена, пока вы её редактировали. Изменения не сохранены.',
                createUrl: `/add?${params.toString()}`,
            });
        }

        // Оптимистическая блокировка: если с момента открытия формы запись
        // успел изменить кто-то другой, не затираем его правки молча.
        const current = versionOf(activity);
        if (version && current && version !== current) {
            // Ссылка «продолжить редактирование»: та же форма, но с актуальной
            // версией записи и подставленными значениями пользователя.
            const params = new URLSearchParams();
            if (req.query.auth) params.set('auth', String(req.query.auth));
            params.set('date', values.date);
            params.set('steps', values.steps);
            params.set('calories', values.calories);

            return res.status(409).render('conflict', {
                title: 'Изменения не сохранены',
                id,
                current: { date: activity.date, steps: activity.steps, calories: activity.calories },
                attempted: values,
                continueUrl: `/edit/${id}?${params.toString()}`,
            });
        }

        await activity.update(data);
        res.redirect(home(res));
    } catch (err) {
        next(err);
    }
});

// POST /delete/:id — удаление записи (только администратор)
router.post('/delete/:id', requireAdmin, logGuard, async (req, res, next) => {
    try {
        const id = parseId(req.params.id);
        if (id === null) return next();                 // некорректный id — 404

        const activity = await PzActivity.findByPk(id);
        if (!activity) {
            return res.status(410).render('gone', {
                title: 'Запись удалена',
                message: 'Эта запись уже была удалена ранее (возможно, другим администратором).',
                createUrl: null,
            });
        }
        await activity.destroy();
        res.redirect(home(res));
    } catch (err) {
        next(err);
    }
});

// GET /item/:id — детальная страница
router.get('/item/:id', async (req, res, next) => {
    try {
        const id = parseId(req.params.id);
        if (id === null) return next();

        const activity = await PzActivity.findByPk(id);
        if (!activity) {
            return next(); // передаём управление дальше — попадём в 404-middleware
        }
        const allIds = (await PzActivity.findAll({ attributes: ['id'], order: [['id', 'ASC']] })).map(r => r.id);
        const rowNum = allIds.indexOf(id) + 1;
        res.render('item', { title: `Активность №${rowNum}`, activity });
    } catch (err) {
        next(err);
    }
});

module.exports = router;
