import '@testing-library/jest-dom';

// Stable env for API helpers in tests
process.env.NEXT_PUBLIC_API_URL = 'http://localhost:8000/api';

// Keep Sentry disabled in unit tests (no DSN required)
delete process.env.NEXT_PUBLIC_SENTRY_DSN;