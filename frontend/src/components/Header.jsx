import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Bell, Menu, X } from 'lucide-react';
import { api, label, NOTIFICATIONS_EVENT, notificationsChanged } from '../api.js';
import { stamp } from '../format.js';
import { useAuth } from '../AuthContext.jsx';
import Avatar from './Avatar.jsx';

export default function Header() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const bar = useRef(null);
  const [navOpen, setNavOpen] = useState(false);
  const [panel, setPanel] = useState(null);
  const [notes, setNotes] = useState([]);
  const [scrolled, setScrolled] = useState(false);

  const loadNotes = () => {
    if (!localStorage.getItem('token')) { setNotes([]); return; }
    api('/notifications').then(setNotes).catch(() => setNotes([]));
  };

  useEffect(() => { setNavOpen(false); setPanel(null); }, [location.pathname]);

  useEffect(() => {
    loadNotes();
    const sync = () => loadNotes();
    window.addEventListener(NOTIFICATIONS_EVENT, sync);
    window.addEventListener('focus', sync);
    return () => {
      window.removeEventListener(NOTIFICATIONS_EVENT, sync);
      window.removeEventListener('focus', sync);
    };
  }, [user]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 6);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onPointer = (event) => {
      if (!bar.current?.contains(event.target)) setPanel(null);
    };
    const onKey = (event) => {
      if (event.key === 'Escape') { setPanel(null); setNavOpen(false); }
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const unread = notes.filter((n) => !n.isRead).length;
  const toggle = (name) => setPanel((current) => (current === name ? null : name));

  const openNote = async (note) => {
    setPanel(null);
    if (!note.isRead) {
      try {
        await api(`/notifications/${note.id}/read`, { method: 'POST' });
        notificationsChanged();
      } catch { /* the link still opens */ }
    }
  };

  const markAll = async () => {
    try {
      await api('/notifications/read-all', { method: 'POST' });
      notificationsChanged();
    } catch { /* panel stays open so the user can retry */ }
  };

  return (
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}`} ref={bar}>
      <div className="top">
        <Link to="/" className="brand" onClick={() => setNavOpen(false)}>
          <span className="brand-mark" aria-hidden="true">U</span>
          <span className="brand-copy"><strong>UniTrade</strong><small>NSU</small></span>
        </Link>
        <nav id="primary-navigation" className={`primary-nav${navOpen ? ' is-open' : ''}`} aria-label="Main navigation">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/browse">Browse</NavLink>
          {user && <NavLink to="/sell">Sell</NavLink>}
          {user && <NavLink to="/messages">Messages</NavLink>}
        </nav>
        <div className="header-end">
          {user ? (
            <div className="header-tools">
              <div className="menu">
                <button
                  className="icon-btn"
                  type="button"
                  aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
                  aria-expanded={panel === 'bell'}
                  onClick={() => toggle('bell')}
                >
                  <Bell size={18} strokeWidth={1.75} aria-hidden="true" />
                  {unread > 0 && <span className="count">{unread > 9 ? '9+' : unread}</span>}
                </button>
                {panel === 'bell' && (
                  <div className="menu-panel notes-panel">
                    <div className="panel-head">
                      <strong>Notifications</strong>
                      {unread > 0 && <button type="button" className="text-btn" onClick={markAll}>Mark all read</button>}
                    </div>
                    {notes.length === 0 && <p className="empty">No notifications yet.</p>}
                    <ul>
                      {notes.slice(0, 8).map((n) => (
                        <li key={n.id} className={n.isRead ? '' : 'unread'}>
                          <Link to={n.link} onClick={() => openNote(n)}>
                            <em>{label(n.eventType)}</em>
                            <span>{n.message}</span>
                            <small><time dateTime={n.createdAt}>{stamp(n.createdAt).full}</time></small>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <Link className="panel-foot" to="/activity?tab=alerts" onClick={() => setPanel(null)}>All notifications</Link>
                  </div>
                )}
              </div>
              <div className="menu">
                <button className="account-btn" type="button" aria-label={`Account menu for ${user.displayName}`} aria-expanded={panel === 'account'} onClick={() => toggle('account')}>
                  <Avatar user={user} />
                  <span className="account-name">{user.displayName}</span>
                </button>
                {panel === 'account' && (
                  <div className="menu-panel account-panel">
                    <p className="who"><strong>{user.displayName}</strong><small>{user.email}</small></p>
                    <Link to="/profile">Profile</Link>
                    <Link to="/activity">Activity</Link>
                    <Link to="/messages">Messages</Link>
                    {user.role === 'ADMIN' && <Link to="/admin">Reports</Link>}
                    <button type="button" onClick={() => { setPanel(null); logout(); }}>Sign out</button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <Link className="btn btn-primary header-signin" to="/auth">Sign in</Link>
          )}
          <button
            className="menu-toggle"
            type="button"
            aria-label={navOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={navOpen}
            aria-controls="primary-navigation"
            onClick={() => setNavOpen((open) => !open)}
          >
            {navOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </header>
  );
}
