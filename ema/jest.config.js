/**
 * Root Jest Configuration
 * 
 * This configuration runs tests from both the API and React Native
 * directories as separate projects, aggregating results into a single output.
 */

module.exports = {
  reporters: [
    'default',
    require.resolve('./scripts/integrationAdviceReporter.js')
  ],
  projects: [
    {
      displayName: 'API',
      rootDir: '<rootDir>/api',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/__tests__/**/*.spec.ts', '<rootDir>/__tests__/**/*.test.ts'],
      moduleFileExtensions: ['ts', 'js', 'json'],
      transform: {
        '^.+\\.tsx?$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.json' }]
      }
    },
    {
      displayName: 'React Native',
      rootDir: '<rootDir>/reactnative',
      preset: 'jest-expo',
      moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
      setupFilesAfterEnv: ['@testing-library/jest-native/extend-expect'],
      moduleNameMapper: {
        '^react-native$': 'react-native',
        '^@/(.*)$': '<rootDir>/src/$1',
        '\\.(css|less|scss|sass)$': 'identity-obj-proxy'
      },
      testPathIgnorePatterns: ['/node_modules/', '/dist/', '/build/', '/docs/'],
      testMatch: ["<rootDir>/__tests__/**/*.test.{ts,tsx,js,jsx}"],
    }
  ]
};
