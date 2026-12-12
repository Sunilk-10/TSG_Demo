import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useContent, childPath } from '../../content/ContentContext.jsx';
import useMediaQuery from '../../hooks/useMediaQuery.js';

// Navigation tree built from the live content (edited in /admin).
function buildNav(sections, categories) {
  return [
    ...sections.filter((s) => s.show !== false).map((s) => ({
      id: s.id,
      label: s.label,
      path: s.path,
      items: s.children.filter((c) => c.show !== false).map((c) => ({ label: c.title, to: childPath(s, c) })),
    })),
    {
      id: 'gallery',
      label: 'Gallery',
      path: '/gallery',
      items: categories.slice(0, 5).map((c) => ({ label: c.label, to: `/gallery?category=${c.id}` })),
    },
    {
      id: 'careers',
      label: 'Careers',
      path: '/careers',
      items: [
        { label: 'Current openings', to: '/careers#openings' },
        { label: 'Apply online', to: '/careers#apply' },
      ],
    },
    {
      id: 'contact',
      label: 'Contact',
      path: '/contact',
      items: [
        { label: 'Admission Enquiry', to: '/admissions#enquiry' },
        { label: 'Feedback & Grievances', to: '/contact#feedback' },
        { label: 'Location & Map', to: '/contact#map' },
      ],
    },
  ];
}

export default function Navigation({ open }) {
  const { sections, gallery } = useContent();
  const NAV = buildNav(sections, gallery.categories);
  const [openId, setOpenId] = useState(null);
  const isDesktop = useMediaQuery('(min-width: 1281px)');
  const canHover = useMediaQuery('(hover: hover)');
  const navRef = useRef(null);
  const closeTimer = useRef(null);
  const location = useLocation();

  useEffect(() => setOpenId(null), [location.pathname, location.search]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && openId) {
        const btn = navRef.current?.querySelector(`[aria-controls="menu-${openId}"]`);
        setOpenId(null);
        btn?.focus();
      }
    };
    const onPointer = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) setOpenId(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [openId]);

  const hoverEnabled = isDesktop && canHover;
  const enter = (id) => {
    if (!hoverEnabled) return;
    clearTimeout(closeTimer.current);
    setOpenId(id);
  };
  const leave = () => {
    if (!hoverEnabled) return;
    closeTimer.current = setTimeout(() => setOpenId(null), 160);
  };

  const onButtonKey = (e, id) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpenId(id);
      requestAnimationFrame(() => navRef.current?.querySelector(`#menu-${id} a`)?.focus());
    }
  };

  const onMenuKey = (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const links = [...e.currentTarget.querySelectorAll('a')];
    const i = links.indexOf(document.activeElement);
    if (i === -1) return;
    e.preventDefault();
    const next = e.key === 'ArrowDown' ? (i + 1) % links.length : (i - 1 + links.length) % links.length;
    links[next].focus();
  };

  return (
    <nav
      id="primary-nav"
      ref={navRef}
      className={`primary-nav ${open ? 'is-open' : ''}`}
      aria-label="Main navigation"
    >
      <ul className="primary-nav__list">
        {NAV.map((item, idx) => {
          const expanded = openId === item.id;
          const alignRight = idx >= NAV.length - 3;
          return (
            <li
              key={item.id}
              className={`nav-item ${expanded ? 'is-expanded' : ''}`}
              onMouseEnter={() => enter(item.id)}
              onMouseLeave={leave}
            >
              <div className="nav-item__row">
                <NavLink to={item.path} className="nav-item__link">
                  {item.label.replace(' +', '')}
                  {item.label.endsWith('+') && <span className="nav-plus">+</span>}
                </NavLink>
                <button
                  type="button"
                  className="nav-item__toggle"
                  aria-expanded={expanded}
                  aria-controls={`menu-${item.id}`}
                  aria-label={`${expanded ? 'Hide' : 'Show'} ${item.label.replace(' +', '')} pages`}
                  onClick={() => setOpenId(expanded ? null : item.id)}
                  onKeyDown={(e) => onButtonKey(e, item.id)}
                >
                  <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                    <path d="M2 4.5l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" />
                  </svg>
                </button>
              </div>
              <ul
                id={`menu-${item.id}`}
                className={`dropdown ${alignRight ? 'dropdown--right' : ''} ${item.items.length > 8 ? 'dropdown--cols' : ''}`}
                hidden={!expanded}
                onKeyDown={onMenuKey}
              >
                <li>
                  <Link to={item.path} className="dropdown__overview">
                    {item.label.replace(' +', '')} overview
                  </Link>
                </li>
                {item.items.map((sub) => (
                  <li key={sub.to}>
                    <Link to={sub.to}>{sub.label}</Link>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
        <li className="nav-item nav-item--cta">
          <NavLink to="/admissions" className="btn btn--primary">
            Admissions
          </NavLink>
        </li>
      </ul>
    </nav>
  );
}
