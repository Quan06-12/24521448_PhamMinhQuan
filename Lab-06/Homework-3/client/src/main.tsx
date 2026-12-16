import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import * as Sentry from '@sentry/react';
import App from './App';
import { CrashScreen } from './components/CrashScreen';
import { initObservability } from './lib/observability';

// Sentry starts before React renders, so errors during the first render are captured too.
initObservability();

const container = document.getElementById('root');
if (!container) throw new Error('Root container #root is missing in index.html');

// React 19 root. Errors caught by the ErrorBoundary are reported by the boundary itself; the root
// hooks report the rest (uncaught and recoverable), so nothing is sent twice.
const report = Sentry.reactErrorHandler();
createRoot(container, {
  onUncaughtError: (error, info) => report(error, { componentStack: info.componentStack ?? null }),
  onRecoverableError: (error, info) => report(error, { componentStack: info.componentStack ?? null }),
}).render(
  <StrictMode>
    <Sentry.ErrorBoundary fallback={<CrashScreen />}>
      <App />
    </Sentry.ErrorBoundary>
  </StrictMode>,
);
