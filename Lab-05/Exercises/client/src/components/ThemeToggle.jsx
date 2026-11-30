import { memo } from 'react';
import { SunMoon } from 'lucide-react';
import { useAppDispatch } from '../context/appContext';

// memo + dispatch-only subscription: App re-renders on page change, ThemeToggle does not.
export const ThemeToggle = memo(function ThemeToggle() {
  const dispatch = useAppDispatch();

  return (
    <button
      type="button"
      className="touch-btn"
      aria-label="Toggle dark and light theme"
      onClick={() => dispatch({ type: 'TOGGLE_THEME' })}
    >
      <SunMoon size={20} aria-hidden="true" />
    </button>
  );
});
