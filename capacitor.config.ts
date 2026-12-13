import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Capacitor configuration.
 *
 * The Android app loads the production web build from its own `public` folder.
 * There is no `server.url` and no localhost: the game must work with no network
 * and without the Freebuff preview proxy.
 */
const config: CapacitorConfig = {
  appId: 'com.thevikingoftheweb.jadedynasties',
  appName: 'Jade Dynasties',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#1d3a4f',
    // IndexedDB and the save slots stay on the local origin of the app.
    webContentsDebuggingEnabled: false,
  },
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: false,
      backgroundColor: '#12261f',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#12261f',
      overlaysWebView: false,
    },
  },
};

export default config;
