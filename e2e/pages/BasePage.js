// Базовый класс для всех Page Object (аналог BasePage из методички).
// Инкапсулирует общие операции с элементами и явные ожидания (WebDriverWait),
// чтобы Page Object'ы содержали только локаторы и бизнес-шаги, без дублирования.
const { until } = require('selenium-webdriver');
const { BASE_URL, TIMEOUT } = require('../config');

class BasePage {
    constructor(driver) {
        this.driver = driver;
    }

    // Открыть страницу по относительному пути
    async open(path = '') {
        await this.driver.get(BASE_URL + path);
    }

    // Явное ожидание: элемент найден и виден — затем вернуть его
    async waitVisible(locator, timeout = TIMEOUT) {
        await this.driver.wait(until.elementLocated(locator), timeout);
        const el = this.driver.findElement(locator);
        await this.driver.wait(until.elementIsVisible(el), timeout);
        return el;
    }

    // Ввод текста: дождаться, очистить, ввести
    async type(locator, text) {
        const el = await this.waitVisible(locator);
        await el.clear();
        await el.sendKeys(text);
    }

    // Клик: дождаться видимости и доступности, затем нажать
    async click(locator) {
        const el = await this.waitVisible(locator);
        await this.driver.wait(until.elementIsEnabled(el), TIMEOUT);
        await el.click();
    }

    // Прочитать текст элемента
    async getText(locator) {
        const el = await this.waitVisible(locator);
        return el.getText();
    }

    // Отображён ли элемент (без падения теста, если его нет)
    async isDisplayed(locator, timeout = TIMEOUT) {
        try {
            await this.driver.wait(until.elementLocated(locator), timeout);
            const el = this.driver.findElement(locator);
            return await el.isDisplayed();
        } catch {
            return false;
        }
    }

    async title() {
        return this.driver.getTitle();
    }
}

module.exports = BasePage;
