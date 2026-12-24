const test = require('node:test');
const assert = require('node:assert/strict');
const PagesManager = require('../lib/PagesManager');

test('findByFileName returns the matching page without modifying filenames', () => {
    const firstPage = { fileName: 'first.md' };
    const secondPage = { fileName: 'second.md' };
    const pagesManager = Object.create(PagesManager.prototype);
    pagesManager.pages = [firstPage, secondPage];

    assert.equal(pagesManager.findByFileName('second.md'), secondPage);
    assert.equal(firstPage.fileName, 'first.md');
    assert.equal(secondPage.fileName, 'second.md');
});

test('findByFileName returns null when no page matches', () => {
    const pagesManager = Object.create(PagesManager.prototype);
    pagesManager.pages = [{ fileName: 'first.md' }];

    assert.equal(pagesManager.findByFileName('missing.md'), null);
});
