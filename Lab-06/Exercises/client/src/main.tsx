import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

// React 19 root (Ex 0.1 / slide 23): legacy ReactDOM.render was removed in React 19.
const container = document.getElementById('root');
if (!container) throw new Error('Root container #root is missing in index.html');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);