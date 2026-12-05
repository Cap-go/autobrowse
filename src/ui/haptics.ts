import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

/**
 * Haptic feedback, used sparingly: toggles, selections and results, never on
 * every tap. Silent on the web and on app binaries that predate the plugin
 * (a live update can ship this code before the store build does).
 */
const available = (): boolean => Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('Haptics');

const run = (feedback: () => Promise<void>): void => {
  if (available()) void feedback().catch(() => undefined);
};

export const haptics = {
  /** Toggles, selection changes, snapping to a position. */
  light: (): void => run(() => Haptics.impact({ style: ImpactStyle.Light })),
  /** A task or action finished well. */
  success: (): void => run(() => Haptics.notification({ type: NotificationType.Success })),
  /** A task or action failed. */
  error: (): void => run(() => Haptics.notification({ type: NotificationType.Error })),
};
