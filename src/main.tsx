/**
 * ============================================================================
 * MAIN APPLICATION ENTRY POINT (main.tsx)
 * ============================================================================
 * 
 * Mounts the root React application into the DOM tree with React StrictMode enabled.
 */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
