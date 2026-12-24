const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const cliPath = path.resolve(__dirname, '../index.js');

const createProject = (t) => {
    const rootPath = fs.mkdtempSync(path.join(os.tmpdir(), 'slova-build-'));
    t.after(() => fs.rmSync(rootPath, { recursive: true, force: true }));

    fs.mkdirSync(path.join(rootPath, 'pages', 'articles'), { recursive: true });
    fs.mkdirSync(path.join(rootPath, 'theme'), { recursive: true });
    fs.writeFileSync(
        path.join(rootPath, 'slova.yml'),
        [
            'pagesDir: ./pages',
            'themeDir: ./theme',
            'destinationDir: ./public',
            'context:',
            '  siteName: Test blog',
            '',
        ].join('\n')
    );
    fs.writeFileSync(
        path.join(rootPath, 'theme', 'main.html'),
        '<!doctype html><title>{{title}}</title><main>{{bodyHtml}}</main><footer>{{siteName}}</footer>'
    );
    fs.writeFileSync(path.join(rootPath, 'theme', 'style.css'), 'body { color: #123; }');

    return rootPath;
};

const runBuild = (rootPath) =>
    spawnSync(process.execPath, [cliPath, 'build'], {
        cwd: rootPath,
        encoding: 'utf8',
    });

test('build generates pages and copies static theme assets in a temporary project', (t) => {
    const rootPath = createProject(t);
    fs.writeFileSync(path.join(rootPath, 'pages', 'welcome.md'), 'title: Home\n----\n# Home\n\nWelcome.');
    fs.writeFileSync(
        path.join(rootPath, 'pages', 'articles', 'guide.md'),
        'title: Guide\n----\n## Getting started\n\nRead this guide.'
    );

    const result = runBuild(rootPath);

    assert.equal(result.status, 0, result.stderr || result.stdout);
    assert.match(fs.readFileSync(path.join(rootPath, 'public', 'welcome.html'), 'utf8'), /<title>Home<\/title>/);
    assert.match(fs.readFileSync(path.join(rootPath, 'public', 'welcome.html'), 'utf8'), /Test blog/);
    assert.equal(fs.existsSync(path.join(rootPath, 'public', 'index.html')), true);
    assert.match(
        fs.readFileSync(path.join(rootPath, 'public', 'articles', 'guide.html'), 'utf8'),
        /<h2>Getting started<\/h2>/
    );
    assert.match(
        fs.readFileSync(path.join(rootPath, 'public', 'articles', 'guide.html'), 'utf8'),
        /Read this guide\./
    );
    assert.equal(fs.readFileSync(path.join(rootPath, 'public', 'style.css'), 'utf8'), 'body { color: #123; }');
    assert.equal(fs.existsSync(path.join(rootPath, 'public', 'main.html')), false);
});

test('build refuses a destination overlapping pages without deleting page files', (t) => {
    const rootPath = createProject(t);
    const pagePath = path.join(rootPath, 'pages', 'keep.md');
    const originalPage = '# Keep this page';
    fs.writeFileSync(pagePath, originalPage);
    fs.writeFileSync(
        path.join(rootPath, 'slova.yml'),
        'pagesDir: ./pages\nthemeDir: ./theme\ndestinationDir: ./pages\n'
    );

    const result = runBuild(rootPath);

    assert.equal(fs.readFileSync(pagePath, 'utf8'), originalPage);
    assert.match(result.stdout + result.stderr, /overlaps the pages directory/);
});
