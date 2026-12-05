require('dotenv').config();

const path = require('path');
const express = require('express');

const webRouter = require('./routes/web');
const apiRouter = require('./api');
const logger = require('./middleware/logger');
const fakeAuth = require('./middleware/fakeAuth');
const cors = require('./middleware/cors');
const { sequelize, PzActivity } = require('./models/pzActivity');

const app = express();
const PORT = process.env.PORT || 3000;

// --- Настройка шаблонизатора EJS ---
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// --- Встроенные middleware (статика подключается до маршрутов) ---
app.use(express.static(path.join(__dirname, 'public')));

// Дефолтные locals, чтобы страницы ошибок рендерились даже если ошибка
// произошла до fakeAuth (например, при разборе битого тела запроса).
app.use((req, res, next) => {
    res.locals.user = { name: 'Гость', role: 'guest' };
    res.locals.authQuery = '';
    next();
});

app.use(express.json());                         // JSON-тело (для API)
app.use(express.urlencoded({ extended: true })); // данные HTML-форм

// --- Кастомные middleware ---
app.use(cors);      // CORS-заголовки (нужны для REST API)
app.use(logger);    // логирование метода, URL и времени
app.use(fakeAuth);  // имитация авторизации (?auth=1)

app.use('/api/v1', apiRouter);            // REST API (ПЗ2)
app.use('/', webRouter);                  // HTML-страницы (EJS, ПЗ1)

// --- Middleware обработки 404 ---
app.use((req, res) => {
    res.status(404).render('404', {
        title: 'Страница не найдена',
        url: req.originalUrl
    });
});

// --- Middleware обработки 500 (четыре параметра — обязательно) ---
app.use((err, req, res, next) => {
    console.error('[ERROR]', err.stack);

    const isApi = req.originalUrl.startsWith('/api');
    const badBody = err.type === 'entity.too.large' || err.type === 'entity.parse.failed' || err.status === 400;

    // Некорректное или слишком большое тело запроса (например, вставка
    // огромной строки в поле или битый JSON) — это ошибка клиента, а не сбой сервера.
    if (badBody) {
        if (isApi) {
            return res.status(400).json({
                error: { code: 'BAD_REQUEST', message: 'Тело запроса слишком велико или имеет неверный формат (невалидный JSON).' }
            });
        }
        return res.status(400).render('500', {
            title: 'Некорректный запрос',
            message: 'Переданные данные слишком велики или имеют неверный формат.'
        });
    }

    // Для API всегда отвечаем JSON, а не HTML-страницей
    if (isApi) {
        return res.status(500).json({
            error: { code: 'INTERNAL_ERROR', message: err.message || 'Внутренняя ошибка сервера' }
        });
    }

    res.status(500).render('500', {
        title: 'Ошибка сервера',
        message: err.message
    });
});

// Создаём таблицу PzActivities (если её нет) и запускаем сервер
async function start() {
    try {
        await sequelize.authenticate();
        await sequelize.sync({ alter: true });

        const count = await PzActivity.count();
        if (count === 0) {
            await PzActivity.bulkCreate([
                { date: '2026-09-05', steps: 8200, calories: 420 },
                { date: '2026-09-06', steps: 6100, calories: 315 },
            ]);
            console.log('Таблица PzActivities наполнена тестовыми записями');
        }

        // Наполнение таблиц REST API (ПЗ2) начальными данными
        await require('./api/store').seed();

        // Ограничения целостности на уровне самой БД (длины, диапазоны,
        // допустимые значения) — чтобы их нельзя было обойти в обход приложения
        await require('./models/constraints').applyConstraints(sequelize);
    } catch (err) {
        console.warn('БД недоступна при старте:', err.message);
    }

    app.listen(PORT, () => {
        console.log(`Сервер запущен: http://localhost:${PORT}`);
    });
}

start();
