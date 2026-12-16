/// <reference types="vite/client" />

// Typed client env. Only public VITE_* values live here; secrets (Pusher secret, Firebase private
// key, Sentry auth token) never reach the browser bundle.
interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
  readonly VITE_FIREBASE_API_KEY: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN: string;
  readonly VITE_FIREBASE_PROJECT_ID: string;
  readonly VITE_FIREBASE_APP_ID: string;
  readonly VITE_PUSHER_KEY: string;
  readonly VITE_PUSHER_CLUSTER: string;
  readonly VITE_SENTRY_DSN: string;
  readonly VITE_SENTRY_TRACES_SAMPLE_RATE: string;
  readonly VITE_RELEASE: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
