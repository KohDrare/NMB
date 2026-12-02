import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
import './glass.css';
import '@fontsource/anton/latin-400.css';
import './vice.css';
import { startUpdater } from './updater';
import { initScrollLock } from './scrolllock';
initScrollLock();

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);

if (!import.meta.env.DEV) startUpdater();
