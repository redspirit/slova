const fs = require('fs');
const path = require('path');

const canonicalizePath = (value) => {
    let currentPath = path.resolve(value);
    const remainingParts = [];

    while (true) {
        try {
            fs.lstatSync(currentPath);
            return path.resolve(fs.realpathSync(currentPath), ...remainingParts);
        } catch (error) {
            if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') {
                throw error;
            }

            const parentPath = path.dirname(currentPath);
            if (parentPath === currentPath) {
                throw error;
            }

            remainingParts.unshift(path.basename(currentPath));
            currentPath = parentPath;
        }
    }
};

const containsPath = (parentPath, childPath) => {
    const relativePath = path.relative(parentPath, childPath);
    return relativePath === '' || (!relativePath.startsWith(`..${path.sep}`) && relativePath !== '..' && !path.isAbsolute(relativePath));
};

const pathsOverlap = (firstPath, secondPath) =>
    containsPath(firstPath, secondPath) || containsPath(secondPath, firstPath);

const resolveSafeDestination = ({ destinationDir, rootPath, pagesDir, themeDir }) => {
    const requestedDestination = path.resolve(destinationDir);
    try {
        if (fs.lstatSync(requestedDestination).isSymbolicLink()) {
            throw new Error(`Unsafe destination directory "${requestedDestination}": destination must not be a symbolic link`);
        }
    } catch (error) {
        if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') {
            throw error;
        }
    }

    const destination = canonicalizePath(destinationDir);
    const projectRoot = canonicalizePath(rootPath);

    if (destination === path.parse(destination).root) {
        throw new Error(`Unsafe destination directory: refusing to use filesystem root "${destination}"`);
    }

    if (containsPath(destination, projectRoot)) {
        throw new Error(`Unsafe destination directory "${destination}": it contains the project root "${projectRoot}"`);
    }

    for (const [label, directory] of [['pages', pagesDir], ['theme', themeDir]]) {
        const protectedPath = canonicalizePath(directory);
        if (pathsOverlap(destination, protectedPath)) {
            throw new Error(`Unsafe destination directory "${destination}": it overlaps the ${label} directory "${protectedPath}"`);
        }
    }

    return destination;
};

const resolveOutputPath = (destinationDir, route) => {
    if (typeof route !== 'string' || route.trim() === '') {
        throw new Error('Page URL must be a non-empty relative path');
    }

    if (route.includes('\\') || route.includes('\0')) {
        throw new Error(`Unsafe page URL "${route}"`);
    }

    const routeParts = route.replace(/^\/+|\/+$/g, '').split('/');
    if (
        routeParts.length === 0 ||
        routeParts.some((part) => part === '' || part === '.' || part === '..') ||
        /^[a-z]:/i.test(routeParts[0])
    ) {
        throw new Error(`Unsafe page URL "${route}"`);
    }

    const lastPart = routeParts.pop();
    routeParts.push(`${lastPart}.html`);

    const outputPath = path.resolve(destinationDir, ...routeParts);
    const canonicalDestination = canonicalizePath(destinationDir);
    const canonicalOutputPath = canonicalizePath(outputPath);
    if (
        !containsPath(destinationDir, outputPath) ||
        outputPath === destinationDir ||
        !containsPath(canonicalDestination, canonicalOutputPath)
    ) {
        throw new Error(`Page URL "${route}" resolves outside the destination directory`);
    }

    return outputPath;
};

module.exports = {
    resolveSafeDestination,
    resolveOutputPath,
};
