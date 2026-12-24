const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { resolveSafeDestination, resolveOutputPath } = require('../lib/safePaths');

const createFixture = () => {
    const rootPath = fs.mkdtempSync(path.join(os.tmpdir(), 'slova-safe-paths-'));
    const pagesDir = path.join(rootPath, 'pages');
    const themeDir = path.join(rootPath, 'theme');
    fs.mkdirSync(pagesDir);
    fs.mkdirSync(themeDir);

    return {
        rootPath,
        pagesDir,
        themeDir,
        destinationDir: path.join(rootPath, 'public'),
    };
};

test('resolveSafeDestination allows a separate output directory inside the project', () => {
    const config = createFixture();

    assert.equal(
        resolveSafeDestination(config),
        path.join(fs.realpathSync(config.rootPath), 'public')
    );
});

test('resolveSafeDestination rejects the project root and protected source directories', () => {
    const config = createFixture();

    assert.throws(() => resolveSafeDestination({ ...config, destinationDir: config.rootPath }), /contains the project root/);
    assert.throws(() => resolveSafeDestination({ ...config, destinationDir: config.pagesDir }), /overlaps the pages directory/);
    assert.throws(() => resolveSafeDestination({ ...config, destinationDir: config.themeDir }), /overlaps the theme directory/);
});

test('resolveSafeDestination rejects an output directory that contains the project', () => {
    const config = createFixture();
    const parentDir = path.dirname(config.rootPath);

    assert.throws(() => resolveSafeDestination({ ...config, destinationDir: parentDir }), /contains the project root/);
});

test('resolveOutputPath keeps generated files inside destination and appends html extension', () => {
    const destinationDir = path.join(path.sep, 'tmp', 'site');

    assert.equal(resolveOutputPath(destinationDir, 'blog/post'), path.join(destinationDir, 'blog', 'post.html'));
});

test('resolveOutputPath rejects traversal and malformed routes', () => {
    const destinationDir = path.join(path.sep, 'tmp', 'site');

    for (const route of ['../outside', 'blog/../outside', 'blog//post', 'C:/outside', 'blog\\outside', '']) {
        assert.throws(() => resolveOutputPath(destinationDir, route), /Unsafe page URL|non-empty relative path/);
    }
});

test('resolveOutputPath rejects an existing symlink that points outside destination', () => {
    const fixture = createFixture();
    const outsideDir = path.join(fixture.rootPath, 'outside');
    fs.mkdirSync(fixture.destinationDir);
    fs.mkdirSync(outsideDir);
    fs.symlinkSync(outsideDir, path.join(fixture.destinationDir, 'linked'));

    assert.throws(
        () => resolveOutputPath(fixture.destinationDir, 'linked/page'),
        /resolves outside the destination directory/
    );
});
