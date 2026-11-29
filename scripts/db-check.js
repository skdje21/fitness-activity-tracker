// Полная проверка состояния базы Postgres: таблицы, количество строк,
// колонки с обязательностью, применённые миграции.
require('dotenv').config();
const { Sequelize } = require('sequelize');

const url = process.env.DATABASE_URL;
if (!url) { console.error('DATABASE_URL не задан'); process.exit(1); }

const s = new Sequelize(url, {
    logging: false,
    dialectOptions: { ssl: { require: true, rejectUnauthorized: false } },
});

(async () => {
    await s.authenticate();
    const host = url.split('@')[1].split('/')[0];
    console.log('Подключено к:', host, '\n');

    const [tables] = await s.query(`
        select table_name from information_schema.tables
        where table_schema = 'public' order by table_name`);

    console.log('ТАБЛИЦА                 СТРОК   СТАТУС');
    console.log('-'.repeat(54));

    // Справочники обязаны быть заполнены, пользовательские данные — нет
    const lookup = ['ActivityTypes', 'AchievementTypes'];
    const system = ['SequelizeMeta'];

    for (const { table_name: t } of tables) {
        const [[{ n }]] = await s.query(`select count(*)::int as n from "${t}"`);
        let status;
        if (system.includes(t)) status = n > 0 ? 'служебная, миграции учтены' : 'ПУСТО — миграций нет!';
        else if (lookup.includes(t)) status = n > 0 ? 'справочник заполнен' : 'ПУСТО — справочник не заполнен!';
        else status = n > 0 ? 'есть данные' : 'пусто (нормально до регистрации)';
        console.log(t.padEnd(22), String(n).padStart(5), '  ', status);
    }

    console.log('\nКОЛОНКИ ТАБЛИЦЫ Activities (важна обязательность):');
    const [cols] = await s.query(`
        select column_name, data_type, is_nullable, column_default
        from information_schema.columns
        where table_schema='public' and table_name='Activities'
        order by ordinal_position`);
    for (const c of cols) {
        console.log('  ', c.column_name.padEnd(14), c.data_type.padEnd(26),
            c.is_nullable === 'NO' ? 'NOT NULL' : 'можно пустым');
    }

    const [mig] = await s.query('select name from "SequelizeMeta" order by name');
    console.log('\nПРИМЕНЕНО МИГРАЦИЙ:', mig.length);
    console.log('Последняя:', mig.length ? mig[mig.length - 1].name : '—');

    const [types] = await s.query('select name from "ActivityTypes" order by name');
    console.log('\nТипы активности:', types.map((r) => r.name).join(', '));

    await s.close();
})().catch((e) => { console.error('ОШИБКА:', e.message); process.exit(1); });
