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
    // Миграция старых типов активностей (cycling → nordic_walking, swimming → stair_climbing)
    await ApiActivity.update({ type: 'nordic_walking' },  { where: { type: 'cycling' } });
    await ApiActivity.update({ type: 'stair_climbing' },  { where: { type: 'swimming' } });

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
            { userId: 2, date: '2026-10-20', type: 'nordic_walking', steps: 0,     calories: 480, durationMin: 50 },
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

