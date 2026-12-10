import type { CapacitorConfig } from '@capacitor/cli';
import { KeyboardResize } from '@capacitor/keyboard';

const config: CapacitorConfig = {
  appId: 'app.capgo.browser',
  appName: 'Auto Browse',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  ios: {
    // The UI manages its own scrolling; never let iOS scroll the whole app
    // (it pushed the address bar away when the keyboard opened).
    scrollEnabled: false,
    // Long-press on a link must not open a Safari preview over the app.
    allowsLinkPreview: false,
    // Info.plist forces dark mode on iOS: match the dark app background so
    // rotation and keyboard transitions never show a black edge.
    backgroundColor: '#212121',
  },
  plugins: {
    // Capacitor 9 defaults Android insetsHandling to 'native', which stops injecting the
    // --safe-area-inset-* CSS variables that src/styles.css reads. Keep the Capacitor 8 behavior.
    SystemBars: {
      insetsHandling: 'css',
    },
    SecureStoragePlugin: {},
    // Capgo live updates: web-layer fixes ship without App Store review.
    // Delta uploads (only changed files) keep downloads tiny.
    CapacitorUpdater: {
      autoUpdate: true,
      // Devices ask for this channel even if no default channel is set in Capgo.
      defaultChannel: 'production',
      // A bad bundle that never calls notifyAppReady() is rolled back.
      appReadyTimeout: 10000,
    },
    Keyboard: {
      // The layout shrinks itself by the keyboard height (see src/ui/keyboard.ts)
      // so the native page frame can follow.
      resize: KeyboardResize.None,
    },
  },
};

export default config;
