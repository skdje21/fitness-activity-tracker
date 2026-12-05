// Валидаторы входных данных для REST API.
// Возвращают объект { ok, errors, value } — ok=false при ошибках валидации.
// Проверка существования userId в БД выполняется в контроллерах (асинхронно).

const ACTIVITY_TYPES = ['walking', 'running', 'nordic_walking', 'stair_climbing', 'other'];
const GOAL_METRICS   = ['steps', 'calories', 'duration'];
const GOAL_PERIODS   = ['day', 'week', 'month'];

const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;
const isEmail = (v) => typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const isDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v));
const PG_INT_MAX = 2147483647; // предел типа INTEGER в PostgreSQL
const isPositiveInt = (v, max = PG_INT_MAX) => Number.isSafeInteger(v) && v >= 0 && v <= max;
const isPositiveNumber = (v, max = 1e9) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max;
const isValidId = (v) => Number.isSafeInteger(v) && v > 0 && v <= PG_INT_MAX;

// --- Users ---
function validateUser(body, { partial = false } = {}) {
    const errors = {};
    const value = {};

    if (!partial || 'name' in body) {
        if (!isNonEmptyString(body.name)) errors.name = 'Имя обязательно, строка';
        else value.name = body.name.trim();
    }
    if (!partial || 'email' in body) {
        if (!isEmail(body.email)) errors.email = 'Некорректный email';
        else value.email = body.email.trim().toLowerCase();
    }
    return { ok: Object.keys(errors).length === 0, errors, value };
}

// --- Activities ---
function validateActivity(body, { partial = false } = {}) {
    const errors = {};
    const value = {};

    if (!partial || 'userId' in body) {
        const uid = Number(body.userId);
        if (!isValidId(uid)) errors.userId = 'userId: целое положительное число';
        else value.userId = uid;
    }
    if (!partial || 'date' in body) {
        if (!isDate(body.date)) errors.date = 'date: формат YYYY-MM-DD';
        else value.date = body.date;
    }
    if (!partial || 'type' in body) {
        if (!ACTIVITY_TYPES.includes(body.type)) errors.type = `type: один из [${ACTIVITY_TYPES.join(', ')}]`;
        else value.type = body.type;
    }
    if (!partial || 'steps' in body) {
        if (body.steps === undefined && partial) { /* skip */ }
        else if (!isPositiveInt(body.steps, 1000000)) errors.steps = 'steps: целое 0..1000000';
        else value.steps = body.steps;
    }
    if (!partial || 'calories' in body) {
        if (body.calories === undefined && partial) { /* skip */ }
        else if (!isPositiveNumber(body.calories, 100000)) errors.calories = 'calories: число 0..100000';
        else value.calories = body.calories;
    }
    if (!partial || 'durationMin' in body) {
        if (body.durationMin === undefined && partial) { /* skip */ }
        else if (!isPositiveInt(body.durationMin, 10000)) errors.durationMin = 'durationMin: целое 0..10000';
        else value.durationMin = body.durationMin;
    }

    return { ok: Object.keys(errors).length === 0, errors, value };
}

// --- Goals ---
function validateGoal(body, { partial = false } = {}) {
    const errors = {};
    const value = {};

    if (!partial || 'userId' in body) {
        const uid = Number(body.userId);
        if (!isValidId(uid)) errors.userId = 'userId: целое положительное число';
        else value.userId = uid;
    }
    if (!partial || 'metric' in body) {
        if (!GOAL_METRICS.includes(body.metric)) errors.metric = `metric: один из [${GOAL_METRICS.join(', ')}]`;
        else value.metric = body.metric;
    }
    if (!partial || 'target' in body) {
        if (!isPositiveNumber(body.target, 10000000) || body.target === 0) errors.target = 'target: число 0..10000000';
        else value.target = body.target;
    }
    if (!partial || 'period' in body) {
        if (!GOAL_PERIODS.includes(body.period)) errors.period = `period: один из [${GOAL_PERIODS.join(', ')}]`;
        else value.period = body.period;
    }
    if (!partial || 'startDate' in body) {
        if (!isDate(body.startDate)) errors.startDate = 'startDate: формат YYYY-MM-DD';
        else value.startDate = body.startDate;
    }
    if (!partial || 'endDate' in body) {
        if (!isDate(body.endDate)) errors.endDate = 'endDate: формат YYYY-MM-DD';
        else value.endDate = body.endDate;
    }
    if (value.startDate && value.endDate && value.startDate > value.endDate) {
        errors.endDate = 'endDate должна быть не раньше startDate';
    }

    return { ok: Object.keys(errors).length === 0, errors, value };
}

module.exports = {
    validateUser, validateActivity, validateGoal, isValidId,
    ACTIVITY_TYPES, GOAL_METRICS, GOAL_PERIODS,
};
