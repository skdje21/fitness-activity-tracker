// Page Object экрана входа. Содержит локаторы элементов формы и бизнес-шаги.
// Тесты вызывают методы этого класса и не работают с локаторами напрямую.
const { By } = require('selenium-webdriver');
const BasePage = require('./BasePage');

class LoginPage extends BasePage {
    // Локаторы элементов формы входа
    emailInput = By.css('input[type="email"]');
    passwordInput = By.css('input[type="password"]');
    submitButton = By.css('.auth-submit');
    errorMessage = By.css('.auth-error');

    // Открыть экран входа (без токена приложение показывает форму входа)
    async openLogin() {
        await this.open('/');
    }

    async enterEmail(email) {
        await this.type(this.emailInput, email);
    }

    async enterPassword(password) {
        await this.type(this.passwordInput, password);
    }

    async submit() {
        await this.click(this.submitButton);
    }

    // Полный сценарий входа
    async login(email, password) {
        await this.enterEmail(email);
        await this.enterPassword(password);
        await this.submit();
    }

    // Текст сообщения об ошибке
    async getErrorText() {
        return this.getText(this.errorMessage);
    }

    // Показана ли ошибка
    async isErrorShown() {
        return this.isDisplayed(this.errorMessage, 6000);
    }
}

module.exports = LoginPage;
