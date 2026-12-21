'use strict';
/* Lint setup. The app is plain browser scripts that share one global scope, so the names declared at the top
   of each script file are collected here and given to every file: that way "no-undef" still catches typos. */
const fs = require('node:fs');
const path = require('node:path');
const js = require('@eslint/js');
const globals = require('globals');
const espree = require('espree');

const JS_DIR = path.join(__dirname, 'web', 'assets', 'js');
/* index.html loads these as one app; the others (cloud, login, firebase-init) are self-contained */
const APP_FILES = [
  ...fs
    .readFileSync(path.join(__dirname, 'web', 'index.html'), 'utf8')
    .matchAll(/<script src="assets\/js\/([^"]+)"/g)
].map(m => m[1]);

function names(pattern, out) {
  if (!pattern) return;
  if (pattern.type === 'Identifier') out.push(pattern.name);
  else if (pattern.type === 'ObjectPattern')
    pattern.properties.forEach(p => names(p.value || p.argument, out));
  else if (pattern.type === 'ArrayPattern') pattern.elements.forEach(e => names(e, out));
  else if (pattern.type === 'RestElement') names(pattern.argument, out);
  else if (pattern.type === 'AssignmentPattern') names(pattern.left, out);
}
const shared = {};
for (const f of APP_FILES) {
  const ast = espree.parse(fs.readFileSync(path.join(JS_DIR, f), 'utf8'), {
    ecmaVersion: 2022,
    sourceType: 'script'
  });
  const out = [];
  for (const node of ast.body) {
    if (node.type === 'FunctionDeclaration') out.push(node.id.name);
    else if (node.type === 'VariableDeclaration') node.declarations.forEach(d => names(d.id, out));
  }
  out.forEach(n => {
    shared[n] = 'writable';
  });
}

module.exports = [
  { ignores: ['node_modules/**', 'web/assets/vendor/**', 'web/config/**'] },
  js.configs.recommended,
  {
    files: ['web/assets/js/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'script',
      globals: { ...globals.browser, firebase: 'readonly', SGS: 'readonly', ...shared }
    },
    rules: {
      'no-redeclare': ['error', { builtinGlobals: false }],
      'no-unused-vars': ['warn', { vars: 'local', args: 'none', caughtErrors: 'none' }],
      'no-empty': ['error', { allowEmptyCatch: true }],
      eqeqeq: ['warn', 'always', { null: 'ignore' }]
    }
  },
  {
    files: ['tests/**/*.js', 'eslint.config.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'commonjs', globals: { ...globals.node } },
    rules: { 'no-unused-vars': ['warn', { args: 'none' }] }
  }
];
