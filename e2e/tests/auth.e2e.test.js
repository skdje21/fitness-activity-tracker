// Автоматизированные UI-тесты формы входа (Selenium WebDriver + Jest + Page Object Model).
// Лабораторная работа №4: 1 позитивный и 3 негативных сценария.
const { Builder } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const LoginPage = require('../pages/LoginPage');
const HomePage = require('../pages/HomePage');
const { API_URL, HEADLESS } = require('../config');

// Тестовый пользователь с уникальным email (создаётся перед тестами, удаляется после)
const USER = {
    name: 'E2E Tester',
    email: `e2e_${Date.now()}@example.com`,
    password: 'TestPass123',
};

// Обращение к бэкенду для подготовки/очистки данных
async function api(method, path, body, token) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(API_URL + path, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
}

let driver;

// Подготовка: регистрируем тестового пользователя (для позитивного сценария)
beforeAll(async () => {
    await api('POST', '/auth/register', USER);
});

// Очистка: входим и удаляем тестовый аккаунт, чтобы не оставлять следов
afterAll(async () => {
    try {
        const { data } = await api('POST', '/auth/login', { email: USER.email, password: USER.password });
        if (data && data.token) await api('DELETE', '/auth/me', null, data.token);
    } catch { /* очистка не критична */ }
});

// Новый браузер перед каждым тестом, закрытие — после (изоляция тестов)
beforeEach(async () => {
    const options = new chrome.Options();
    if (HEADLESS) options.addArguments('--headless=new');
    options.addArguments('--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--window-size=1280,900');
    driver = await new Builder().forBrowser('chrome').setChromeOptions(options).build();
});

afterEach(async () => {
    if (driver) await driver.quit();
});

describe('Форма входа — автоматизированные сценарии', () => {

    // ПОЗИТИВНЫЙ сценарий
    test('Позитивный: вход с верными данными открывает приложение', async () => {
        const login = new LoginPage(driver);
        await login.openLogin();
        await login.login(USER.email, USER.password);

        const home = new HomePage(driver);
        expect(await home.isLoaded()).toBe(true);
    });

    // НЕГАТИВНЫЙ 1: неверный пароль существующего пользователя
    test('Негативный: неверный пароль — показывается ошибка', async () => {
        const login = new LoginPage(driver);
        await login.openLogin();
        await login.login(USER.email, 'WrongPassword999');

        expect(await login.isErrorShown()).toBe(true);
        const text = await login.getErrorText();
        expect(text.toLowerCase()).toContain('неверный');
    });

    // НЕГАТИВНЫЙ 2: несуществующий email
    test('Негативный: несуществующий email — показывается ошибка', async () => {
        const login = new LoginPage(driver);
        await login.openLogin();
        await login.login(`nobody_${Date.now()}@example.com`, 'SomePass123');

        expect(await login.isErrorShown()).toBe(true);
    });

    // НЕГАТИВНЫЙ 3: слишком короткий пароль (клиентская валидация не пускает)
    test('Негативный: короткий пароль — валидация не пропускает', async () => {
        const login = new LoginPage(driver);
        await login.openLogin();
        await login.login(USER.email, '123');

        expect(await login.isErrorShown()).toBe(true);
        const text = await login.getErrorText();
        expect(text.toLowerCase()).toContain('6');
    });
});
