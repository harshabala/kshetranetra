export const WARGAME_TUTORIAL_STORAGE_KEY = 'kn_wargame_tutorial_done';

export function isWargameTutorialDone(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(WARGAME_TUTORIAL_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markWargameTutorialDone(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WARGAME_TUTORIAL_STORAGE_KEY, '1');
  } catch {
    // ignore quota / privacy mode
  }
}

export function clearWargameTutorialDone(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(WARGAME_TUTORIAL_STORAGE_KEY);
  } catch {
    // ignore
  }
}