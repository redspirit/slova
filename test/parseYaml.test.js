const test = require('node:test');
const assert = require('node:assert/strict');
const parseYaml = require('../lib/parseYaml');

test('parseYaml treats empty YAML as an empty object', () => {
    assert.deepEqual(parseYaml('', 'empty.yml'), {});
    assert.deepEqual(parseYaml('  \n', 'empty.yml'), {});
});

test('parseYaml reports invalid YAML with its source', () => {
    assert.throws(
        () => parseYaml('key: [unterminated', 'settings.yml'),
        (error) => error.message.includes('Invalid YAML in settings.yml:')
    );
});

test('parseYaml rejects non-object YAML roots', () => {
    assert.throws(
        () => parseYaml('- first\n- second', 'settings.yml'),
        /expected a mapping\/object at the document root/
    );
});
