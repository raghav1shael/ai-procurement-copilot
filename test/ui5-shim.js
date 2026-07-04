'use strict';
// Minimal shim so UI5's sap.ui.define modules can be loaded and unit-tested
// directly under plain Node.js, without a browser or the UI5 runtime.
global.sap = { ui: {} };
const path = require('path');

function loadUI5Module(relPath, deps) {
  const fullPath = path.join(__dirname, '..', 'webapp', relPath);
  let factory;
  global.sap.ui.define = function (depList, fn) {
    factory = fn;
  };
  delete require.cache[require.resolve(fullPath)];
  require(fullPath);
  const resolvedDeps = (deps || []).map(d => d);
  return factory.apply(null, resolvedDeps);
}

module.exports = { loadUI5Module };
