import * as Sentry from '@sentry/react';
import { onCLS, onINP, onLCP, type Metric } from 'web-vitals';
import { API } from './api';

// Sentry error tracking + performance (slide 21). Off when VITE_SENTRY_DSN is empty (local runs,
// CI, Playwright), so tests never send events. The DSN is public by design: it only allows
// sending events to this project.
const dsn = import.meta.env.VITE_SENTRY_DSN;
export const sentryEnabled = Boolean(dsn);

// Google's "good" thresholds (web.dev/vitals). Used to tag every reported value.
export const VITAL_BUDGET = { LCP: 2500, INP: 200, CLS: 0.1 } as const;
type VitalName = keyof typeof VITAL_BUDGET;

export function withinBudget(name: VitalName, value: number): boolean {
  return value <= VITAL_BUDGET[name];
}

function report(metric: Metric): void {
  const name = metric.name as VitalName;
  // Distribution metric per vital (p75 in Sentry), tagged with web-vitals' own rating.
  Sentry.metrics.distribution(`web_vital.${name.toLowerCase()}`, metric.value, {
    unit: name === 'CLS' ? 'none' : 'millisecond',
    attributes: { rating: metric.rating, within_budget: withinBudget(name, metric.value), navigation: metric.navigationType },
  });
  if (import.meta.env.DEV) console.info(`[vitals] ${name}=${metric.value.toFixed(name === 'CLS' ? 3 : 0)} (${metric.rating})`);
}

// LCP, INP and CLS from the web-vitals library (each callback fires when the value is final,
// e.g. when the tab is hidden). browserTracingIntegration also attaches them to the page-load span.
export function trackCoreWebVitals(): void {
  onLCP(report);
  onINP(report);
  onCLS(report);
}

export function initObservability(): void {
  if (!dsn) return;
  Sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    release: import.meta.env.VITE_RELEASE || undefined,
    integrations: [Sentry.browserTracingIntegration()],
    // Small app with little traffic: trace every page load. Lower this for real traffic.
    tracesSampleRate: Number(import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE ?? '1'),
    // Trace headers only to our own API (the server's CORS allowlist accepts sentry-trace/baggage).
    tracePropagationTargets: [API],
  });
  trackCoreWebVitals();
}
