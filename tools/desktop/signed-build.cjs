// The same targets and resources as the default build, with mandatory signing.
const { build } = require('../../package.json');
module.exports = {
    ...build,
    forceCodeSigning: true,
    win: { ...build.win, signExecutable: true }
};
