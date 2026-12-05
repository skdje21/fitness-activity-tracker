// Ограничения целостности НА УРОВНЕ БАЗЫ ДАННЫХ.
//
// Проверки в validators.js выполняются в приложении, и их можно обойти
// (прямой SQL, другой клиент, ошибка в коде). Ограничения ниже создаются
// в самой схеме, поэтому СУБД физически не позволит записать неверные данные.
//
// Все операции идемпотентны (DROP IF EXISTS + ADD), модуль можно
// запускать при каждом старте приложения.

// Удаление дубликатов UNIQUE, которые накопил sync({ alter: true })
const DEDUPE_UNIQUE = `
DO $$
DECLARE r record;
BEGIN
    FOR r IN
        SELECT c.conname
        FROM pg_constraint c
        JOIN pg_class t ON t.oid = c.conrelid
        WHERE t.relname = 'api_users' AND c.contype = 'u'
    LOOP
        EXECUTE format('ALTER TABLE api_users DROP CONSTRAINT %I', r.conname);
    END LOOP;
END $$;`;

// [таблица, имя ограничения, тело]
const CONSTRAINTS = [
    // --- Пользователи ---
    ['api_users', 'uq_api_users_email',   `UNIQUE (email)`],
    ['api_users', 'chk_users_name_len',   `CHECK (char_length(btrim(name)) BETWEEN 2 AND 100)`],
    ['api_users', 'chk_users_email_fmt',  `CHECK (email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')`],

    // --- Активности ---
    ['api_activities', 'chk_act_type',     `CHECK (type IN ('walking','running','nordic_walking','stair_climbing','other'))`],
    ['api_activities', 'chk_act_steps',    `CHECK (steps BETWEEN 0 AND 1000000)`],
    ['api_activities', 'chk_act_calories', `CHECK (calories >= 0 AND calories <= 100000)`],
    ['api_activities', 'chk_act_duration', `CHECK ("durationMin" BETWEEN 0 AND 10000)`],
    ['api_activities', 'chk_act_date',     `CHECK (date >= DATE '2000-01-01')`],

    // --- Цели ---
    ['api_goals', 'chk_goal_metric', `CHECK (metric IN ('steps','calories','duration'))`],
    ['api_goals', 'chk_goal_period', `CHECK (period IN ('day','week','month'))`],
    ['api_goals', 'chk_goal_target', `CHECK (target > 0 AND target <= 10000000)`],
    ['api_goals', 'chk_goal_range',  `CHECK ("startDate" <= "endDate")`],

    // --- Активности веб-интерфейса (ПЗ1) ---
    ['"PzActivities"', 'chk_pz_steps',    `CHECK (steps BETWEEN 0 AND 999999)`],
    ['"PzActivities"', 'chk_pz_calories', `CHECK (calories >= 0 AND calories <= 999999)`],
    ['"PzActivities"', 'chk_pz_date',     `CHECK (date >= DATE '2000-01-01')`],

    // --- Журнал запросов ---
    ['"RequestLogs"', 'chk_log_status', `CHECK ("statusCode" IS NULL OR "statusCode" BETWEEN 100 AND 599)`],
];

async function applyConstraints(sequelize) {
    const applied = [];
    const failed = [];

    try {
        await sequelize.query(DEDUPE_UNIQUE);
    } catch (err) {
        failed.push(['api_users', 'dedupe', err.message]);
    }

    for (const [table, name, body] of CONSTRAINTS) {
        try {
            await sequelize.query(`ALTER TABLE ${table} DROP CONSTRAINT IF EXISTS ${name}`);
            await sequelize.query(`ALTER TABLE ${table} ADD CONSTRAINT ${name} ${body}`);
            applied.push(name);
        } catch (err) {
            // Ограничение не удалось применить (например, в таблице уже есть
            // данные, которые ему не соответствуют) — сообщаем, но не падаем.
            failed.push([table, name, err.message]);
        }
    }

    console.log(`Ограничения БД: применено ${applied.length}, не удалось ${failed.length}`);
    failed.forEach(([t, n, m]) => console.warn(`  [!] ${t}.${n}: ${m}`));
    return { applied, failed };
}

module.exports = { applyConstraints };
