declare module 'jest-axe' {
  import type { AxeResults } from 'axe-core';

  export function axe(container: Element | Document, options?: unknown): Promise<AxeResults>;

  export const toHaveNoViolations: {
    toHaveNoViolations(results: AxeResults): { pass: boolean; message: () => string };
  };
}

declare namespace jest {
  interface Matchers<R> {
    toHaveNoViolations(): R;
  }
}