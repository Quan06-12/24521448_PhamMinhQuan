import { useState } from 'react';
import { AdminResultPanel } from './components/AdminResultPanel';
import { AuthDialog } from './components/AuthDialog';
import { ReactionForm } from './components/ReactionForm';
import { ReactionStories } from './components/ReactionStories';
import { RecentResults } from './components/RecentResults';
import { StandingsTable } from './components/StandingsTable';
import { StreakHero } from './components/StreakHero';
import { useAuth } from './hooks/useAuth';
import { useReactions } from './hooks/useReactions';
import { useTracker } from './hooks/useTracker';
import { firebaseReady } from './lib/firebase';
import './styles/global.css';
import './styles/tracker.css';

// HW3: Man Dan FC crisis tracker - live losing streak, 2nd-from-bottom gap, league table,
// recent results and 24 h fan reaction stories. Admins record results; everyone sees them live.
export default function App() {
  const { user, loading, signIn, signUp, signOut } = useAuth();
  const { summary, status, error, announcement } = useTracker();
  const reactions = useReactions();
  const [authOpen, setAuthOpen] = useState(false);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="app-header">
        <div className="app-header__inner">
          <p className="brand">
            <span aria-hidden="true">⚽</span> Man Dan FC Crisis Tracker
          </p>
          <div className="auth-area">
            {loading ? (
              <span className="muted">Checking session…</span>
            ) : user ? (
              <>
                <span>
                  Signed in as <strong>{user.username}</strong>
                </span>
                <button type="button" className="ghost-button" onClick={() => void signOut()}>
                  Sign out
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setAuthOpen(true)} disabled={!firebaseReady}>
                Sign in
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="main" className="layout">
        <h1 className="page-title">How bad is it for Man Dan FC?</h1>

        {status === 'loading' && <p className="muted">Loading the table…</p>}
        {error && (
          <p role="alert" className="form-error">
            {status === 'error' ? `Could not load the tracker: ${error}` : `Showing the last update (${error})`}
          </p>
        )}

        {summary && (
          <>
            <StreakHero summary={summary} announcement={announcement} />
            <div className="split">
              <StandingsTable rows={summary.standings} focusTeam={summary.team} />
              <RecentResults team={summary.team} matches={summary.recent} />
            </div>
            <div className="split">
              <ReactionStories
                reactions={reactions.reactions}
                matches={summary.recent}
                team={summary.team}
                now={reactions.now}
                status={reactions.status}
              />
              <ReactionForm signedIn={Boolean(user)} team={summary.team} matches={summary.recent} onPosted={reactions.addReaction} />
            </div>
            {user && (
              <AdminResultPanel
                teams={summary.standings.map((r) => r.team).sort((a, b) => a.localeCompare(b, 'en'))}
                focusTeam={summary.team}
                nextMatchday={(summary.recent[0]?.matchday ?? 0) + 1}
              />
            )}
          </>
        )}
      </main>

      <AuthDialog open={authOpen} onClose={() => setAuthOpen(false)} onSignIn={signIn} onSignUp={signUp} />
    </>
  );
}
