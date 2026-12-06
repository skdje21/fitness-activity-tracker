// Page Object основного интерфейса после входа.
// Используется, чтобы проверить, что вход прошёл успешно.
const { By } = require('selenium-webdriver');
const BasePage = require('./BasePage');

class HomePage extends BasePage {
    navbar = By.css('.navbar'); // панель навигации появляется только после входа
    pageTitle = By.css('.page-title');

    // Загружен ли интерфейс авторизованного пользователя
    async isLoaded() {
        return this.isDisplayed(this.navbar, 12000);
    }
}

module.exports = HomePage;
