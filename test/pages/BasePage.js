const { By, until } = require('selenium-webdriver');

class BasePage {
    constructor(driver) {
        this.driver = driver;
        this.timeout = 5000;
    }

    async open(url) {
        await this.driver.get(url);
    }

    async findElement(locator) {
        await this.driver.wait(until.elementLocated(locator), this.timeout);
        return this.driver.findElement(locator);
    }

    async type(locator, text) {
        const el = await this.findElement(locator);
        await el.clear();
        await el.sendKeys(text);
    }

    async setValueByJs(locator, value) {
        const el = await this.findElement(locator);
        await this.driver.executeScript(
            "arguments[0].value = arguments[1]; arguments[0].dispatchEvent(new Event('input'));",
            el, value
        );
    }

    async waitForUrl(substring, timeout) {
        await this.driver.wait(async () => {
            const url = await this.driver.getCurrentUrl();
            return url.includes(substring);
        }, timeout || this.timeout);
    }

    async click(locator) {
        const el = await this.findElement(locator);
        await el.click();
    }

    async getText(locator) {
        const el = await this.findElement(locator);
        return el.getText();
    }

    async getTitle() {
        return this.driver.getTitle();
    }

    async elementsExist(locator) {
        const els = await this.driver.findElements(locator);
        return els.length > 0;
    }

    async getElements(locator) {
        return this.driver.findElements(locator);
    }
}

module.exports = BasePage;
