const path = require('path');

// Конфигурация только для E2E-тестов (Selenium). Запускаются отдельно от модульных.
module.exports = {
    rootDir: path.resolve(__dirname, '..'),
    testMatch: ['<rootDir>/e2e/tests/**/*.test.js'],
    testTimeout: 60000, // UI-тесты медленнее модульных
    maxWorkers: 1, // браузерные тесты выполняем последовательно
};
