import { useAppDispatch, useAppState } from './context/appContext';
import { ThemeToggle } from './components/ThemeToggle';
import { EvidenceGrid } from './components/EvidenceGrid';
import { ReelsFeed } from './components/ReelsFeed';
import { ChatRoom } from './components/ChatRoom';
import { useEvidenceMcp } from './hooks/useEvidenceMcp';

const TABS = [
  { id: 'archive', label: 'Archive (Ex 0.2)' },
  { id: 'reels', label: 'Reels (Ex 1.1)' },
  { id: 'chat', label: 'Chat (Ex 2)' },
];
const FILTERS = ['', 'Himass', 'TanVuu'];

export default function App() {
  const { activeTab, filterTag } = useAppState();
  const dispatch = useAppDispatch();
  useEvidenceMcp(); // Ex 3.1: read-only WebMCP tool

  return (
    <main className="app-shell">
      <header className="top-bar">
        <h1>#JusticeForHimassTanVuu</h1>

        <nav className="toolbar" aria-label="Views and filters">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className="touch-btn"
              aria-pressed={activeTab === tab.id}
              onClick={() => dispatch({ type: 'SET_TAB', payload: tab.id })}
            >
              {tab.label}
            </button>
          ))}

          {activeTab === 'archive' &&
            FILTERS.map((tag) => (
              <button
                key={tag || 'all'}
                type="button"
                className="touch-btn"
                aria-pressed={filterTag === tag}
                onClick={() => dispatch({ type: 'SET_FILTER', payload: tag })}
              >
                {tag || 'All'}
              </button>
            ))}

          <ThemeToggle />
        </nav>
      </header>

      {activeTab === 'reels' && <ReelsFeed />}
      {activeTab === 'archive' && <EvidenceGrid />}
      {activeTab === 'chat' && <ChatRoom />}
    </main>
  );
}