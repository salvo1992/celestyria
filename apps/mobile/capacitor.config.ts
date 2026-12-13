import type { CapacitorConfig } from '@capacitor/cli';

/**
 * The web app is server-rendered (Next.js App Router, database-backed), so the
 * native shell loads the deployed HTTPS origin instead of a static bundle.
 * Set MOBILE_SERVER_URL to the production URL before `cap sync`.
 *
 * A fully offline bundle would require a static export of a subset of pages:
 * that is a product decision, not a build flag, and is not enabled here.
 */
const serverUrl = process.env.MOBILE_SERVER_URL ?? 'https://celestyria.example';

const config: CapacitorConfig = {
  appId: 'it.celestyria.atelier',
  appName: 'CELESTYRIA',
  webDir: 'www',
  backgroundColor: '#F4EFE4',
  server: {
    url: serverUrl,
    cleartext: false,
    allowNavigation: ['celestyria.example', '*.celestyria.example'],
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      backgroundColor: '#F4EFE4',
      showSpinner: false,
      androidScaleType: 'CENTER_CROP',
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#F4EFE4',
    },
  },
  ios: {
    contentInset: 'always',
    scheme: 'CELESTYRIA',
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
