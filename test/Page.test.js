const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const Page = require('../lib/Page');

const createPageFile = (content) => {
    const pagesDir = fs.mkdtempSync(path.join(os.tmpdir(), 'slova-page-'));
    const filePath = path.join(pagesDir, 'sample.md');
    fs.writeFileSync(filePath, content);

    return { pagesDir, filePath };
};

test('Page handles Markdown without an h1 and uses h2 as the title fallback', (t) => {
    const { pagesDir, filePath } = createPageFile('## Secondary heading\n\nPage content.');
    t.after(() => fs.rmSync(pagesDir, { recursive: true, force: true }));

    const page = new Page(filePath, null, {
        pagesDir,
        dateTimeFormat: 'DD.MM.YYYY',
    });

    assert.equal(page.title, 'Secondary heading');
    assert.match(page.bodyHtml, /<h2>Secondary heading<\/h2>/);
    assert.match(page.bodyHtml, /Page content\./);
});

test('Page treats empty front matter as empty metadata', (t) => {
    const { pagesDir, filePath } = createPageFile('----\n----\n\nPage content.');
    t.after(() => fs.rmSync(pagesDir, { recursive: true, force: true }));

    const page = new Page(filePath, null, {
        pagesDir,
        dateTimeFormat: 'DD.MM.YYYY',
    });

    assert.deepEqual(page.meta, {});
    assert.equal(page.title, 'sample');
    assert.match(page.bodyHtml, /Page content\./);
});

test('Page reports malformed front matter with the source filename', (t) => {
    const { pagesDir, filePath } = createPageFile('title: [unterminated\n----\nPage content.');
    t.after(() => fs.rmSync(pagesDir, { recursive: true, force: true }));

    assert.throws(
        () => new Page(filePath, null, { pagesDir, dateTimeFormat: 'DD.MM.YYYY' }),
        (error) => error.message.includes(`Invalid YAML in front matter in ${filePath}`)
    );
});
