import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
import './glass.css';
import '@fontsource/oswald/latin-500.css';
import '@fontsource/oswald/latin-600.css';
import '@fontsource/oswald/latin-700.css';
import './vice.css';
import '@fontsource/caveat/latin-600.css';
import '@fontsource/caveat/latin-700.css';
import '@fontsource/patrick-hand/latin-400.css';
import './cahier.css';
import './epure.css';
import '@fontsource/press-start-2p';
import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/600.css';
import './gameboy.css';
import './glass-cards.css';
import { startUpdater } from './updater';
import { initScrollLock } from './scrolllock';
initScrollLock();

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);

if (!import.meta.env.DEV) startUpdater();
