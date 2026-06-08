export async function importWithRetry<T>(
  importFn: () => Promise<T>,
  retries = 2,
  delayMs = 600
): Promise<T> {
  try {
    return await importFn();
  } catch (error) {
    if (retries <= 0) throw error;
    await new Promise((resolve) => window.setTimeout(resolve, delayMs));
    return importWithRetry(importFn, retries - 1, delayMs);
  }
}