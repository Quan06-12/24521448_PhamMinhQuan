import { ThemeToggle } from './components/ThemeToggle';
import { FilterBar } from './components/FilterBar';
import { ReelsFeed } from './components/ReelsFeed';
import { CaseTimeline } from './components/CaseTimeline';
import { AuthButton } from './components/AuthButton';
import { AgentPanel } from './components/AgentPanel';
import { useAuth } from './hooks/useAuth';
import { useWebMcpRegistry } from './agent/webmcpRegistry';
import './styles/Layout.css';

export default function App() {
  const auth = useAuth();
  useWebMcpRegistry(auth.user); // agent interface: 3 WebMCP tools

  return (
    <main className="app-shell">
      <header className="top-bar">
        <h1>#JusticeForHimassTanVuu · Evidence Copilot</h1>
        <div className="toolbar">
          <AuthButton {...auth} />
          <ThemeToggle />
        </div>
      </header>
      <FilterBar />
      <div className="hw1-layout">
        <ReelsFeed user={auth.user} />
        <div className="side-column">
          <AgentPanel user={auth.user} />
          <CaseTimeline />
        </div>
      </div>
    </main>
  );
}