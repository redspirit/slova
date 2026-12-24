const pathLib = require('path');
const merge = require('deepmerge');
const { readFileSync } = require('fs');
const argv = require('minimist')(process.argv.slice(2))._;
const parseYaml = require('./parseYaml');

const relativePathParam = argv[1];
let rootPath = process.cwd();

if (relativePathParam) {
    rootPath = pathLib.resolve(rootPath, relativePathParam);
}

const toAbsolutePath = (path) => {
    return pathLib.join(rootPath, path);
};

module.exports = (defaults) => {
    const defaultConfig = {
        context: defaults?.context || {},
        pagesDir: defaults?.pagesDir || './pages',
        themeDir: defaults?.themeDir || './template',
        destinationDir: defaults?.destinationDir || './public',
        dateTimeFormat: defaults?.dateTimeFormat || 'DD.MM.YYYY',
        serverPort: defaults?.serverPort || 9090,
        rootPath,
    };

    let configPath = toAbsolutePath('./slova.yml');
    let userConfig = {};
    try {
        userConfig = parseYaml(readFileSync(configPath, 'utf8'), configPath);
    } catch (error) {
        if (error.code !== 'ENOENT') {
            throw error;
        }
    }

    if (userConfig.contextFile) {
        const contextFile = pathLib.resolve(rootPath, userConfig.contextFile);
        defaultConfig.context = parseYaml(readFileSync(contextFile, 'utf8'), contextFile);
    }

    let resultConfig = merge(defaultConfig, userConfig);

    resultConfig.pagesDir = toAbsolutePath(resultConfig.pagesDir);
    resultConfig.themeDir = toAbsolutePath(resultConfig.themeDir);
    resultConfig.destinationDir = toAbsolutePath(resultConfig.destinationDir);

    return resultConfig;
};
