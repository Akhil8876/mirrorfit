import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { saveNow, getState, openProject, openBaori } from './store';
import './styles.css';

window.addEventListener('beforeunload', saveNow);

// A page built for one project opens straight into it (set by the hosting page).
const auto = (window as unknown as { __IBT_AUTOOPEN?: string }).__IBT_AUTOOPEN;
if (auto === 'baori' && !getState().project) {
  const saved = getState().index.find((p) => p.name.startsWith('Baori'));
  if (saved) openProject(saved.id); else openBaori();
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
