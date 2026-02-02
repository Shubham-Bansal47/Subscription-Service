module.exports = {
  env: {
    browser: true,
    commonjs: true,
    es2021: true,
    mocha: true,
  },
  plugins: ['mocha'],
  extends: [
    'airbnb-base',
    'plugin:mocha/recommended',
    'plugin:prettier/recommended',
  ],
  parserOptions: {
    ecmaVersion: 12,
    sourceType: 'script', // or 'module' if using ES modules
  },
  rules: {
    'no-await-in-loop': 0,
    'consistent-return': 0,
    'comma-dangle': 0,
    'no-console': 0,
    'prettier/prettier': 0,
    'linebreak-style': [
      'error',
      process.platform === 'win32' ? 'windows' : 'unix',
    ],
    'mocha/valid-test-description': [
      'error',
      /^should/,
      ['it', 'specify', 'test'],
      'Should start with "should"',
    ],
    'import/no-extraneous-dependencies': [
      'error',
      {
        devDependencies: true,
      },
    ],
    'no-param-reassign': ['error', { props: false }],
  },
};
