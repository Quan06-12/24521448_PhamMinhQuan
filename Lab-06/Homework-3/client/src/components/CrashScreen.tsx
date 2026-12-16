// Fallback for Sentry.ErrorBoundary: the crash is reported, the user gets a way back.
export function CrashScreen() {
  return (
    <main id="main" className="layout">
      <h1 className="page-title">Something went wrong</h1>
      <p role="alert">The tracker crashed. The error was reported; reload the page to try again.</p>
      <button type="button" onClick={() => window.location.reload()}>
        Reload
      </button>
    </main>
  );
}
