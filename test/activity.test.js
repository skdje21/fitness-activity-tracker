const { Builder, Browser } = require('selenium-webdriver');
const assert = require('assert');
const HomePage = require('./pages/HomePage');
const AddPage = require('./pages/AddPage');

describe('Fitness Activity Tracker — веб-интерфейс', function () {
    this.timeout(30000);

    let driver;
    let homePage;
    let addPage;

    beforeEach(async function () {
        driver = await new Builder().forBrowser(Browser.CHROME).build();
        homePage = new HomePage(driver);
        addPage = new AddPage(driver);
    });

    afterEach(async function () {
        await driver.quit();
    });

    // ===================== ПОЗИТИВНЫЙ СЦЕНАРИЙ =====================

    it('Позитивный: успешное добавление активности', async function () {
        // 1. Открываем главную, запоминаем количество строк
        await homePage.open('1');
        const rowsBefore = await homePage.getRowCount();

        // 2. Переходим на страницу добавления
        await addPage.open('1');

        // 3. Заполняем форму корректными данными
        await addPage.fillForm({
            date: '2026-12-01',
            steps: '7500',
            calories: '350',
        });

        // 4. Отправляем форму
        await addPage.submit();

        // 5. Ждём редиректа на главную (PRG-паттерн)
        await homePage.waitForUrl('/?auth=', 10000);
        const rowsAfter = await homePage.getRowCount();
        assert.strictEqual(rowsAfter, rowsBefore + 1,
            'После добавления количество строк должно увеличиться на 1');

        // 6. Последняя строка содержит введённые данные
        const lastRow = await homePage.getLastRowText();
        assert.ok(lastRow.includes('7500'), 'Последняя строка содержит шаги 7500');
        assert.ok(lastRow.includes('350'), 'Последняя строка содержит калории 350');
    });

    // ===================== НЕГАТИВНЫЕ СЦЕНАРИИ =====================

    it('Негативный 1: отправка пустой формы — все поля с ошибками', async function () {
        // 1. Открываем форму добавления
        await addPage.open('1');

        // 2. Не заполняем ничего, сразу отправляем
        await addPage.submit();

        // 3. Ждём, пока страница перезагрузится с ошибками
        await driver.sleep(1000);
        const hasErrors = await addPage.hasErrors();
        assert.ok(hasErrors, 'Должны отображаться ошибки валидации');

        // 4. Ошибки должны быть для всех трёх полей
        const errorCount = await addPage.getErrorCount();
        assert.strictEqual(errorCount, 3,
            'Должно быть 3 поля с ошибками (дата, шаги, калории)');

        // 5. Текст ошибок присутствует
        const messages = await addPage.getErrorMessages();
        assert.ok(messages.length === 3, 'Должно быть 3 сообщения об ошибках');
    });

    it('Негативный 2: ввод даты из далёкого будущего — ошибка валидации', async function () {
        // 1. Открываем форму
        await addPage.open('1');

        // 2. Заполняем с датой из будущего, остальные поля корректны
        await addPage.fillForm({
            date: '2099-01-01',
            steps: '5000',
            calories: '200',
        });

        // 3. Отправляем
        await addPage.submit();

        // 4. Ждём перезагрузки, должна быть ошибка валидации по полю даты
        await driver.sleep(1000);
        const hasErrors = await addPage.hasErrors();
        assert.ok(hasErrors, 'Должна отображаться ошибка валидации даты');

        const messages = await addPage.getErrorMessages();
        assert.ok(messages.length >= 1, 'Должно быть хотя бы одно сообщение об ошибке');
    });

    it('Негативный 3: ввод нечисловых значений в поля шагов и калорий', async function () {
        // 1. Открываем форму
        await addPage.open('1');

        // 2. Заполняем: дата корректная, шаги — буквы, калории — буквы
        await addPage.fillForm({
            date: '2026-11-15',
            steps: 'abc',
            calories: 'xyz',
        });

        // 3. Отправляем
        await addPage.submit();

        // 4. Ждём перезагрузки, должны быть ошибки валидации
        await driver.sleep(1000);
        const hasErrors = await addPage.hasErrors();
        assert.ok(hasErrors, 'Должны отображаться ошибки валидации');

        const errorCount = await addPage.getErrorCount();
        assert.ok(errorCount >= 2,
            'Должно быть минимум 2 поля с ошибками (шаги и калории)');
    });
});
