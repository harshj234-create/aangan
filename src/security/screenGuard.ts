import { AppState, Platform } from 'react-native';

/**
 * Best-effort privacy: blur/hide content in the app switcher on iOS when possible.
 * Not a security boundary — screenshots on a compromised device can still leak data.
 */
export function enableAppSwitcherPrivacy() {
  if (Platform.OS !== 'ios') return () => {};
  // RN does not expose FLAG_SECURE cross-platform without a native module.
  // Keep a no-op subscription so call sites stay stable when a native module is added later.
  const sub = AppState.addEventListener('change', () => {});
  return () => sub.remove();
}
