const yaml = require('yaml');

const parseYaml = (content, source) => {
    let value;

    try {
        value = yaml.parse(content);
    } catch (error) {
        throw new Error(`Invalid YAML in ${source}: ${error.message}`, { cause: error });
    }

    if (value === null || typeof value === 'undefined') {
        return {};
    }

    if (typeof value !== 'object' || Array.isArray(value)) {
        throw new Error(`Invalid YAML in ${source}: expected a mapping/object at the document root`);
    }

    return value;
};

module.exports = parseYaml;
