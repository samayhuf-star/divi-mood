module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/src/engine/**/*.test.ts', '**/src/*.test.ts', '**/src/oneSignalId.test.ts'],
  globals: { 'ts-jest': { tsconfig: { module: 'commonjs', target: 'es2020', strict: true, esModuleInterop: true, types: ['jest', 'node'] } } },
};
