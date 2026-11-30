# AI Failure Audit — Homework 3

Documented AI hallucinations, anti-patterns, and manual engineering fixes applied during Homework 3.

## 1. CSS Selector Specificity & Active State Contrast (`Layout.module.css`)
- **AI Output:** Generated `.link:hover` and `.active` rules with low contrast or conflicting specificity.
- **Manual Fix:** Corrected selector specificity and verified WCAG contrast for navigation links in `Layout.module.css`.

## 2. Tab-Drift in `setInterval` Countdown Timer (`useAppealSlaTimer.js`)
- **AI Failure:** Naive AI implementations decrement state with `setRemaining(prev => prev - 1000)` inside `setInterval`. Browsers throttle background tabs, causing severe timer drift.
- **Manual Fix:** Replaced incremental subtraction with absolute timestamp math (`deadlineMs - (Date.now() + serverClockOffset)`) and added a `document.addEventListener('visibilitychange', ...)` listener to call `resyncTimerWithServer()` whenever `document.visibilityState === 'visible'`.

## 3. Redundant `useEffect` for Derived Matrix State (`DossierPage.jsx`)
- **AI Failure:** AI often creates `const [matrix, setMatrix] = useState([])` and updates it inside `useEffect([dossier])`, causing extra render cycles and stale intermediate states.
- **Manual Fix:** Computed the Disproportionality Derived Matrix directly during render with `useMemo(() => computeMatrix(dossier), [dossier])`.

## 4. Missing Event Listener Cleanup on Unmount (`useAppealSlaTimer.js`)
- **AI Failure:** Attaching `document.addEventListener('visibilitychange', ...)` without returning a cleanup function leaks listeners across route transitions between `/dossier/himass` and `/dossier/tanvuu`.
- **Manual Fix:** Added `clearInterval(intervalId)` and `document.removeEventListener('visibilitychange', handleVisibilityChange)` in the `useEffect` cleanup return.
