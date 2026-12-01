import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
import './glass.css';
import { startUpdater } from './updater';

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);

if (!import.meta.env.DEV) startUpdater();
