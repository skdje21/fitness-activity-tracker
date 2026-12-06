const { By } = require('selenium-webdriver');
const BasePage = require('./BasePage');

const BASE_URL = 'http://localhost:3000';

class HomePage extends BasePage {
    constructor(driver) {
        super(driver);
        this.tableRows = By.css('table tbody tr');
        this.addLink = By.css('a[href*="/add"]');
        this.heading = By.css('h2');
    }

    async open(auth = '1') {
        await super.open(`${BASE_URL}/?auth=${auth}`);
    }

    async getRowCount() {
        const rows = await this.getElements(this.tableRows);
        return rows.length;
    }

    async getLastRowText() {
        const rows = await this.getElements(this.tableRows);
        if (rows.length === 0) return '';
        return rows[rows.length - 1].getText();
    }

    async clickAdd() {
        await this.click(this.addLink);
    }
}

module.exports = HomePage;
