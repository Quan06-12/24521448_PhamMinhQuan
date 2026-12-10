import { useAppDispatch, useAppState } from '../context/appContext';

const PLAYERS = ['', 'Himass', 'TanVuu'];
const STAGES = ['', 'Qualifier', 'Group Stage', 'Playoffs', 'Grand Final'];

function FilterGroup({ label, filterKey, options, value }) {
  const dispatch = useAppDispatch();
  return (
    <div role="group" aria-label={label} className="toolbar">
      {options.map((opt) => (
        <button
          key={opt || 'all'}
          type="button"
          className="touch-btn"
          aria-pressed={value === opt}
          onClick={() => dispatch({ type: 'SET_FILTER', key: filterKey, value: opt })}
        >
          {opt || `All ${label.toLowerCase()}`}
        </button>
      ))}
    </div>
  );
}

export function FilterBar() {
  const { filters } = useAppState();
  return (
    <nav className="filter-bar" aria-label="Evidence filters">
      <FilterGroup label="Players" filterKey="player" options={PLAYERS} value={filters.player} />
      <FilterGroup label="Stages" filterKey="stage" options={STAGES} value={filters.stage} />
    </nav>
  );
}