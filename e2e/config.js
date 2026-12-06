// Единая точка настроек E2E-тестов.
// Адреса можно переопределить через переменные окружения (локально / прод).
module.exports = {
    BASE_URL: process.env.BASE_URL || 'http://localhost', // адрес фронтенда
    API_URL: process.env.API_URL || 'http://localhost:3000', // адрес бэкенда (для сидинга)
    TIMEOUT: Number(process.env.E2E_TIMEOUT) || 10000, // таймаут явных ожиданий, мс
    HEADLESS: process.env.HEADLESS !== 'false', // браузер без окна (false — показать окно)
};
