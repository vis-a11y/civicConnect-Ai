module.exports = {
  root: true,
  env: { browser: true, es2020: true },
  globals: {
    process: 'readonly',
  },
  extends: [
    'eslint:recommended',
    'plugin:react/recommended',
    'plugin:react/jsx-runtime',
    'plugin:react-hooks/recommended',
  ],
  ignorePatterns: ['dist', '.eslintrc.cjs', 'vite.config.js'],
  parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
  settings: { react: { version: '18.2' } },
  overrides: [
    {
      files: ['webpack.config.js', 'postcss.config.js', 'tailwind.config.js'],
      env: { node: true },
    },
  ],
  rules: {
    'react/prop-types': 'off',
  },
};
