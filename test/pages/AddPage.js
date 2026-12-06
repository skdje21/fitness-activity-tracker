const { By } = require('selenium-webdriver');
const BasePage = require('./BasePage');

const BASE_URL = 'http://localhost:3000';

class AddPage extends BasePage {
    constructor(driver) {
        super(driver);
        this.dateInput = By.id('date');
        this.stepsInput = By.id('steps');
        this.caloriesInput = By.id('calories');
        this.submitButton = By.css('button[type="submit"]');
        this.errorMessages = By.css('.field-msg');
        this.fieldErrors = By.css('.field-error');
    }

    async open(auth = '1') {
        await super.open(`${BASE_URL}/add?auth=${auth}`);
    }

    async fillForm({ date, steps, calories }) {
        if (date !== undefined) await this.setValueByJs(this.dateInput, date);
        if (steps !== undefined) await this.setValueByJs(this.stepsInput, steps);
        if (calories !== undefined) await this.setValueByJs(this.caloriesInput, calories);
    }

    async submit() {
        await this.click(this.submitButton);
    }

    async getErrorMessages() {
        const elements = await this.getElements(this.errorMessages);
        const messages = [];
        for (const el of elements) {
            messages.push(await el.getText());
        }
        return messages;
    }

    async hasErrors() {
        return this.elementsExist(this.fieldErrors);
    }

    async getErrorCount() {
        const els = await this.getElements(this.fieldErrors);
        return els.length;
    }
}

module.exports = AddPage;
