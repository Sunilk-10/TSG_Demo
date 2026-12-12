import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { ContentProvider } from './content/ContentContext.jsx';
import Splash, { shouldShowSplash } from './components/Splash/Splash.jsx';
import './styles/global.css';
import './styles/ribbon-motion.css';
import './styles/theme-modern.css'; // "Modern premium" look — remove this line to go back to the previous look
import { initLanguage } from './i18n/language.js';

// English / Hindi / Odia (switch in the top strip). Must run before React renders.
initLanguage();

// Decided once per page load so StrictMode's double render can't change it.
const SHOW_SPLASH = shouldShowSplash();

function Root() {
  const [splash, setSplash] = useState(SHOW_SPLASH);
  return (
    <>
      <BrowserRouter>
        <ContentProvider>
          <App />
        </ContentProvider>
      </BrowserRouter>
      {splash && <Splash onDone={() => setSplash(false)} />}
    </>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>,
);
