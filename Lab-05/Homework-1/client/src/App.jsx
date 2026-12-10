import { ThemeToggle } from './components/ThemeToggle';
import { FilterBar } from './components/FilterBar';
import { ReelsFeed } from './components/ReelsFeed';
import { CaseTimeline } from './components/CaseTimeline';
import { AuthButton } from './components/AuthButton';
import { useAuth } from './hooks/useAuth';
import './styles/Layout.css';

export default function App() {
  const auth = useAuth();

  return (
    <main className="app-shell">
      <header className="top-bar">
        <h1>#JusticeForHimassTanVuu · Telemetry Reels</h1>
        <div className="toolbar">
          <AuthButton {...auth} />
          <ThemeToggle />
        </div>
      </header>
      <FilterBar />
      <div className="hw1-layout">
        <ReelsFeed user={auth.user} />
        <CaseTimeline />
      </div>
    </main>
  );
}