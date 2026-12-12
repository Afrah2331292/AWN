import { initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
const e = import.meta.env;
const cfg = { apiKey: e.VITE_FIREBASE_API_KEY, authDomain: e.VITE_FIREBASE_AUTH_DOMAIN, projectId: e.VITE_FIREBASE_PROJECT_ID,
  storageBucket: e.VITE_FIREBASE_STORAGE_BUCKET, messagingSenderId: e.VITE_FIREBASE_MESSAGING_SENDER_ID, appId: e.VITE_FIREBASE_APP_ID };
export const configured = Boolean(cfg.apiKey && cfg.projectId && cfg.appId);
export const app = configured ? initializeApp(cfg) : null;
// App Check protects the AI calls from use outside this site
if (app && e.VITE_RECAPTCHA_SITE_KEY) {
  if (e.DEV) self.FIREBASE_APPCHECK_DEBUG_TOKEN = true; // register the token printed in the console
  initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(e.VITE_RECAPTCHA_SITE_KEY), isTokenAutoRefreshEnabled: true });
}
export const auth = app && getAuth(app);
export const db = app && getFirestore(app);