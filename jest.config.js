// Конфигурация модульных тестов (Jest + Supertest).
// E2E-тесты (Selenium) исключены — у них отдельный конфиг e2e/jest.config.js.
module.exports = {
    testPathIgnorePatterns: ['/node_modules/', '/e2e/'],
};
