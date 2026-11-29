require('dotenv').config();

// Локальные настройки — запасной вариант, когда DATABASE_URL не задан
const base = {
    username: process.env.PG_USER || 'postgres',
    password: process.env.PG_PASSWORD || 'postgres',
    host: process.env.PG_HOST || '127.0.0.1',
    port: Number(process.env.PG_PORT) || 5432,
    dialect: 'postgres',
    logging: false,
};

const local = { ...base, database: process.env.PG_DATABASE || 'fitness_tracker' };

// Облачная база одной строкой (Neon и подобные). SSL там обязателен,
// а rejectUnauthorized: false нужен, потому что сертификат подписан
// промежуточным удостоверяющим центром провайдера.
const fromUrl = {
    use_env_variable: 'DATABASE_URL',
    dialect: 'postgres',
    logging: false,
    dialectOptions: { ssl: { require: true, rejectUnauthorized: false } },
};

// DATABASE_URL задан — работаем с облачной базой в любом окружении.
// Это позволяет гонять миграции с локальной машины без NODE_ENV=production.
const useUrl = Boolean(process.env.DATABASE_URL);

module.exports = {
    development: useUrl ? fromUrl : local,

    // Тесты всегда на локальной базе: они чистят таблицы, облако трогать нельзя
    test: { ...base, database: process.env.PG_DATABASE_TEST || 'fitness_tracker_test' },

    production: useUrl ? fromUrl : local,
};
