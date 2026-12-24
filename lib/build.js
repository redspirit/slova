const fse = require('fs-extra');
const PagesManager = require('./PagesManager');
const Renderer = require('./Renderer');
const configFiller = require('./config');
const { copyDirectoryRecursive } = require('./utils');
const { resolveSafeDestination } = require('./safePaths');

const start = async (_config) => {
    let config = configFiller(_config);
    console.log('Config:', config);

    const pagesManager = new PagesManager(config);

    const destinationDir = resolveSafeDestination(config);
    const themeDir = config.themeDir;

    fse.emptyDirSync(destinationDir);
    copyDirectoryRecursive(themeDir, destinationDir, '.html,.htm');

    let renderer = new Renderer(themeDir, destinationDir);
    renderer.setContext(config.context);
    renderer.generateStatic(pagesManager);
};

module.exports = {
    start,
};
