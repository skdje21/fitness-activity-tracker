// Хранилище ресурсов REST API (ПЗ2).
// Данные хранятся в PostgreSQL через Sequelize (как в ПЗ1).
// Методы асинхронные (возвращают Promise) — контроллеры используют await.

const { ApiUser, ApiActivity, ApiGoal } = require('./models');

function makeStore(Model) {
    return {
        async all() {
            return Model.findAll({ order: [['id', 'ASC']] });
        },
        async find(id) {
            return Model.findByPk(Number(id));
        },
        async create(data) {
            return Model.create(data);
        },
        // Полная замена (PUT): валидатор гарантирует наличие всех полей
        async replace(id, data) {
            const row = await Model.findByPk(Number(id));
            if (!row) return null;
            await row.update(data);
            return row;
        },
        // Частичное обновление (PATCH)
        async patch(id, data) {
            const row = await Model.findByPk(Number(id));
            if (!row) return null;
            await row.update(data);
            return row;
        },
        async remove(id) {
            const n = await Model.destroy({ where: { id: Number(id) } });
            return n > 0;
        },
    };
}

const users = makeStore(ApiUser);
const activities = makeStore(ApiActivity);
const goals = makeStore(ApiGoal);

// Наполнение таблиц начальными данными, если они пусты
async function seed() {
    if (await ApiUser.count() === 0) {
        await ApiUser.bulkCreate([
            { name: 'Р. А. Рудковский', email: 'rudkovski@bsuir.by' },
            { name: 'Иван Петров',       email: 'ivanov@bsuir.by' },
        ]);
    }
    if (await ApiActivity.count() === 0) {
        await ApiActivity.bulkCreate([
            { userId: 1, date: '2026-10-20', type: 'walking', steps: 8200,  calories: 420, durationMin: 60 },
            { userId: 1, date: '2026-10-21', type: 'running', steps: 10500, calories: 650, durationMin: 45 },
            { userId: 2, date: '2026-10-20', type: 'cycling', steps: 0,     calories: 480, durationMin: 50 },
        ]);
    }
    if (await ApiGoal.count() === 0) {
        await ApiGoal.bulkCreate([
            { userId: 1, metric: 'steps',    target: 10000, period: 'day',  startDate: '2026-10-01', endDate: '2026-10-31' },
            { userId: 1, metric: 'calories', target: 2500,  period: 'week', startDate: '2026-10-01', endDate: '2026-10-31' },
        ]);
    }
}

module.exports = { users, activities, goals, seed };

// ---------------------------------------------------------------------------
// РАНЕЕ: временное in-memory хранилище в массиве (оставлено для справки).
// Включалось, пока REST API не был переведён на БД.
// ---------------------------------------------------------------------------
// function createStore(seed = []) {
//     const items = [...seed];
//     let nextId = items.reduce((m, it) => Math.max(m, it.id || 0), 0) + 1;
//     return {
//         all() { return items.slice(); },
//         find(id) { return items.find(it => it.id === Number(id)); },
//         create(data) {
//             const item = { id: nextId++, ...data, createdAt: new Date().toISOString() };
//             items.push(item);
//             return item;
//         },
//         replace(id, data) {
//             const idx = items.findIndex(it => it.id === Number(id));
//             if (idx === -1) return null;
//             const kept = { id: items[idx].id, createdAt: items[idx].createdAt };
//             items[idx] = { ...kept, ...data, updatedAt: new Date().toISOString() };
//             return items[idx];
//         },
//         patch(id, data) {
//             const item = items.find(it => it.id === Number(id));
//             if (!item) return null;
//             Object.assign(item, data, { updatedAt: new Date().toISOString() });
//             return item;
//         },
//         remove(id) {
//             const idx = items.findIndex(it => it.id === Number(id));
//             if (idx === -1) return false;
//             items.splice(idx, 1);
//             return true;
//         },
//     };
// }
//
// const users = createStore([
//     { id: 1, name: 'Р. А. Рудковский', email: 'rudkovski@bsuir.by', createdAt: '2026-09-01T10:00:00.000Z' },
//     { id: 2, name: 'Иван Петров',       email: 'ivanov@bsuir.by',     createdAt: '2026-09-02T11:30:00.000Z' },
// ]);
// const activities = createStore([
//     { id: 1, userId: 1, date: '2026-10-20', type: 'walking', steps: 8200, calories: 420, durationMin: 60, createdAt: '2026-10-20T18:00:00.000Z' },
//     { id: 2, userId: 1, date: '2026-10-21', type: 'running', steps: 10500, calories: 650, durationMin: 45, createdAt: '2026-10-21T18:30:00.000Z' },
//     { id: 3, userId: 2, date: '2026-10-20', type: 'cycling', steps: 0,     calories: 480, durationMin: 50, createdAt: '2026-10-20T20:00:00.000Z' },
// ]);
// const goals = createStore([
//     { id: 1, userId: 1, metric: 'steps',    target: 10000, period: 'day',  startDate: '2026-10-01', endDate: '2026-10-31', createdAt: '2026-09-30T12:00:00.000Z' },
//     { id: 2, userId: 1, metric: 'calories', target: 2500,  period: 'week', startDate: '2026-10-01', endDate: '2026-10-31', createdAt: '2026-09-30T12:00:00.000Z' },
// ]);
// module.exports = { users, activities, goals };
