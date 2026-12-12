import { Fragment, Suspense, lazy } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Layout from './components/Layout/Layout.jsx';
import Home from './pages/Home/Home.jsx';
import SectionOverview from './pages/Section/SectionOverview.jsx';
import SubPage from './pages/Section/SubPage.jsx';
import ClubsOverview from './pages/Clubs/ClubsOverview.jsx';
import NotFound from './pages/NotFound/NotFound.jsx';
import { useContent, childPath } from './content/ContentContext.jsx';

const SportPage = lazy(() => import('./pages/Sport/SportPage.jsx'));
const GalleryPage = lazy(() => import('./pages/Gallery/GalleryPage.jsx'));
const Admissions = lazy(() => import('./pages/Admissions/Admissions.jsx'));
const FeesPage = lazy(() => import('./pages/Fees/FeesPage.jsx'));
const ContactPage = lazy(() => import('./pages/Contact/ContactPage.jsx'));
const CareersPage = lazy(() => import('./pages/Contact/CareersPage.jsx'));
const PrivacyPolicy = lazy(() => import('./pages/Privacy/PrivacyPolicy.jsx'));
const AdminApp = lazy(() => import('./admin/AdminApp.jsx'));

// Old address of the Careers page (it used to sit under Contact) — keeps old links and Google results working.
function OldCareersRedirect() {
  const { search, hash } = useLocation();
  return <Navigate to={`/careers${search}${hash}`} replace />;
}

function Loading() {
  return (
    <div className="page-loading" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      Loading…
    </div>
  );
}

export default function App() {
  const { sections } = useContent();
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/admin" element={<AdminApp />} />
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          {sections.map((section) => (
            <Fragment key={section.id}>
              <Route
                path={section.path}
                element={section.id === 'clubs' ? <ClubsOverview section={section} /> : <SectionOverview section={section} />}
              />
              {section.children.filter((child) => child.show !== false).map((child) => (
                <Route key={child.slug} path={childPath(section, child)} element={<SubPage section={section} page={child} />} />
              ))}
              {/* one page per sport: /co-academics/sports/<sport>  (Admin › Sports pages) */}
              {section.children
                .filter((child) => child.slug === 'sports')
                .map((child) => (
                  <Route key="sport" path={`${childPath(section, child)}/:sportSlug`} element={<SportPage section={section} page={child} />} />
                ))}
            </Fragment>
          ))}
          <Route path="/gallery" element={<GalleryPage />} />
          <Route path="/admissions" element={<Admissions />} />
          <Route path="/admissions/fees" element={<FeesPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/careers" element={<CareersPage />} />
          <Route path="/contact/careers" element={<OldCareersRedirect />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
