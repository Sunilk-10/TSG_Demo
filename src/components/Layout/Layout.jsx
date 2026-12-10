import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import TopStrip from './TopStrip.jsx';
import Header from '../Header/Header.jsx';
import Footer from '../Footer/Footer.jsx';
import useScrollReveal from '../../hooks/useScrollReveal.js';

function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el) {
        el.scrollIntoView();
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export default function Layout() {
  const { pathname } = useLocation();
  useScrollReveal();
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <ScrollManager />
      <TopStrip />
      <Header />
      <main id="main" tabIndex={-1}>
        {/* keyed by route so each page fades in */}
        <div key={pathname} className="page-fade">
          <Outlet />
        </div>
      </main>
      <Footer />
    </>
  );
}
