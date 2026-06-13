module.exports = {
  root: true,
  env: { node: true, browser: true, es2021: true, jest: true },
  extends: [ 'eslint:recommended' ],
  parserOptions: { ecmaVersion: 2021, sourceType: 'module' },
  rules: { 'eqeqeq': 'error', 'semi': ['error','always'] }
};
