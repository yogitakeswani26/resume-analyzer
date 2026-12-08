module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts'],
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/server.ts',
  ],
  coverageThreshold: {
    './src/services/realResumeParser.ts': {
      branches: 70,
      functions: 80,
      lines: 90,
      statements: 90,
    },
    './src/services/realAnalysisEngine.ts': {
      branches: 50,
      functions: 90,
      lines: 90,
      statements: 90,
    },
    './src/services/jobMatch.ts': {
      branches: 50,
      functions: 90,
      lines: 90,
      statements: 90,
    },
  },
};
