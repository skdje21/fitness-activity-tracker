require('dotenv').config();

const base = {
    username: process.env.PG_USER || 'postgres',
    password: process.env.PG_PASSWORD || 'postgres',
    host: process.env.PG_HOST || '127.0.0.1',
    port: Number(process.env.PG_PORT) || 5432,
    dialect: 'postgres',
    logging: false,
};

const local = { ...base, database: process.env.PG_DATABASE || 'fitness_tracker' };

const fromUrl = {
    use_env_variable: 'DATABASE_URL',
    dialect: 'postgres',
    logging: false,
    dialectOptions: { ssl: { require: true, rejectUnauthorized: false } },
};

const useUrl = Boolean(process.env.DATABASE_URL);

module.exports = {
    development: useUrl ? fromUrl : local,

    test: { ...base, database: process.env.PG_DATABASE_TEST || 'fitness_tracker_test' },

    production: useUrl ? fromUrl : local,
};
