import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import Avatar from '../components/Avatar.jsx';

export default function Profile() {
  const { user, refresh } = useAuth();
  const [name, setName] = useState(user?.displayName || '');
  const [stats, setStats] = useState({ listings: 0, requests: 0, unread: 0 });
  const [config, setConfig] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (user) setName(user.displayName); }, [user]);

  useEffect(() => {
    let active = true;
    Promise.all([api('/listings/mine'), api('/requests/mine'), api('/notifications'), api('/auth/config')])
      .then(async ([listings, requests, notes, cfg]) => {
        if (!active) return;
        const groups = await Promise.all(listings.map((listing) => api(`/listings/${listing.id}/requests`).catch(() => [])));
        if (!active) return;
        setStats({
          listings: listings.length,
          requests: requests.length + groups.flat().length,
          unread: notes.filter((n) => !n.isRead).length,
        });
        setConfig(cfg);
      })
      .catch((error) => { if (active) setErr(error.message); });
    return () => { active = false; };
  }, []);

  const save = async (event) => {
    event.preventDefault();
    setErr('');
    setMsg('');
    setSaving(true);
    try {
      await api('/auth/me', { method: 'PUT', body: { displayName: name } });
      await refresh();
      setMsg('Name saved.');
    } catch (error) {
      setErr(error.message);
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;
  const google = user.authProvider === 'google';

  return (
    <div className="profile-layout">
      <section className="profile-banner">
        <Avatar user={user} className="avatar-lg" />
        <div>
          <p className="eyebrow">Profile</p>
          <h1>{user.displayName}</h1>
          <p className="meta">{user.email}</p>
          <p className="pills">
            <span className="badge">{google ? 'Google' : 'Campus email'}</span>
            {user.role === 'ADMIN' && <span className="badge">Admin</span>}
            {user.canTrade && <span className="badge done">Can trade</span>}
          </p>
        </div>
      </section>

      <ul className="stat-grid">
        <li><Link to="/activity?tab=listings"><strong>{stats.listings}</strong><span>Listings</span></Link></li>
        <li><Link to="/activity"><strong>{stats.requests}</strong><span>Requests</span></Link></li>
        <li><Link to="/activity?tab=alerts"><strong>{stats.unread}</strong><span>Unread</span></Link></li>
        <li><Link to="/messages"><strong>Inbox</strong><span>Messages</span></Link></li>
      </ul>

      <div className="profile-grid">
        <form className="card form-stack" onSubmit={save}>
          <h2>Display name</h2>
          <div className="field">
            <label htmlFor="display-name">Shown on listings and messages</label>
            <input id="display-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required />
          </div>
          <button className="primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save name'}</button>
          {msg && <p className="ok" role="status">{msg}</p>}
          {err && <p className="error" role="alert">{err}</p>}
        </form>

        <section className="card">
          <h2>Email</h2>
          <p>Sent to <strong>{user.email}</strong> for a new account, a purchase request, and an accepted request. Messages are not emailed.</p>
          <p className="meta">{config?.emailConfigured
            ? 'Email is on.'
            : 'In-app alerts are on. Email is off until SMTP is set in the server.'}</p>
          {!google && <p className="meta">Campus accounts use @{config?.emailDomain || 'northsouth.edu'}.</p>}
        </section>
      </div>
    </div>
  );
}
