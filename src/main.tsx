import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { applyTheme, cachedTheme } from './lib/theme';
import './styles.css';
import './tg.css';

applyTheme(cachedTheme());

// Повторный вход во вкладку: оболочка уже в кэше, splash не нужен.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch(() => {
      /* без service worker сайт работает как обычно */
    });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
