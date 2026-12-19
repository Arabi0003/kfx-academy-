export const INTRO_KEY = 'kfx-intro-seen';
export const INTRO_EVENT = 'kfx:intro-done';

export function introSeen(): boolean {
  try {
    return sessionStorage.getItem(INTRO_KEY) === '1';
  } catch {
    return false;
  }
}

export function markIntroDone(): void {
  try {
    sessionStorage.setItem(INTRO_KEY, '1');
  } catch {
    /* storage unavailable, the intro simply plays again next visit */
  }
  window.dispatchEvent(new Event(INTRO_EVENT));
}
