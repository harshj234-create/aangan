import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** Light buzz for small wins, firm one for success, double for errors. Silent on the web. */
export function buzz(kind: 'tap' | 'success' | 'error' = 'tap') {
  if (Platform.OS === 'web') return;
  const run =
    kind === 'tap'
      ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
      : Haptics.notificationAsync(kind === 'success' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error);
  run.catch(() => {});
}
