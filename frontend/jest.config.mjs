/** @type {import('jest').Config} */
const config = {
  roots: ['<rootDir>/src'],
  testEnvironment: 'jest-environment-jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  testMatch: ['**/__tests__/**/*.(test|spec).(ts|tsx)'],
  testPathIgnorePatterns: ['/node_modules/', '/.next/', '/e2e/'],
  watchman: false,
  maxWorkers: 1,
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  transform: {
    '^.+\\.(ts|tsx)$': [
      'ts-jest',
      {
        tsconfig: {
          jsx: 'react-jsx',
          module: 'commonjs',
          moduleResolution: 'node',
          esModuleInterop: true,
          paths: { '@/*': ['./src/*'] },
          baseUrl: '.',
        },
      },
    ],
  },
  transformIgnorePatterns: ['/node_modules/'],
  collectCoverageFrom: [
    'src/lib/api-errors.ts',
    'src/lib/redirect.ts',
    'src/lib/auth.ts',
    'src/lib/design-tokens.ts',
    'src/hooks/useApiData.ts',
    'src/hooks/useAuth.ts',
    'src/components/ApiErrorBanner.tsx',
    'src/components/Badge.tsx',
    'src/components/DemoDataBadge.tsx',
    'src/components/EnvSetupWizard.tsx',
    'src/components/GlobalAlertBanner.tsx',
    'src/components/GlobalSidebar.tsx',
    'src/components/LiveCounters.tsx',
    'src/components/PageWrapper.tsx',
    'src/components/StatCard.tsx',
    '!src/**/*.d.ts',
  ],
  coverageThreshold: {
    global: {
      lines: 60,
      functions: 50,
      branches: 40,
    },
  },
};

export default config;