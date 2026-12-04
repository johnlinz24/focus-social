module.exports = {
  preset: 'jest-expo',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^nativewind$': '<rootDir>/__mocks__/nativewind.js',
    '^uuid$': '<rootDir>/__mocks__/uuid.js',
    '^focus-blocker$': '<rootDir>/__mocks__/focus-blocker.ts',
  },
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testMatch: ['**/__tests__/**/*.test.{ts,tsx}'],
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/**/index.ts'],
};
