import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, money, label, NOTIFICATIONS_EVENT, notificationsChanged } from '../api.js';
import { stamp } from '../format.js';

const TABS = [
  ['requests', 'Requests'],
  ['listings', 'Listings'],
  ['alerts', 'Notifications'],
];

function Thumb({ listing }) {
  const src = listing.photos?.[0]?.imageUrl;
  return src ? <img className="thumb" src={src} alt="" /> : <span className="thumb noimg">No photo</span>;
}

export default function Activity() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some(([id]) => id === params.get('tab')) ? params.get('tab') : 'requests';
  const [requests, setRequests] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [listings, setListings] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [error, setError] = useState('');

  const load = () => {
    setError('');
    Promise.all([api('/requests/mine'), api('/listings/mine'), api('/notifications')])
      .then(async ([reqs, lists, notes]) => {
        setRequests(reqs);
        setListings(lists);
        setNotifications(notes);
        const groups = await Promise.all(lists.map((listing) => api(`/listings/${listing.id}/requests`).catch(() => [])));
        setIncoming(groups.flat().sort((a, b) => new Date(b.requestedAt) - new Date(a.requestedAt)));
      })
      .catch((e) => setError(e.message));
  };

  useEffect(() => {
    load();
    window.addEventListener(NOTIFICATIONS_EVENT, load);
    return () => window.removeEventListener(NOTIFICATIONS_EVENT, load);
  }, []);

  const markRead = async (id) => {
    setError('');
    try {
      const updated = await api(`/notifications/${id}/read`, { method: 'POST' });
      setNotifications((all) => all.map((n) => (n.id === id ? updated : n)));
      notificationsChanged();
    } catch (e) {
      setError(e.message);
    }
  };

  const markAll = async () => {
    setError('');
    try {
      await api('/notifications/read-all', { method: 'POST' });
      notificationsChanged();
    } catch (e) {
      setError(e.message);
    }
  };

  const choose = (id) => setParams(id === 'requests' ? {} : { tab: id });
  const unread = notifications.filter((n) => !n.isRead).length;

  return (
    <>
      <header className="page-head">
        <div>
          <p className="eyebrow">Account</p>
          <h1>Activity</h1>
        </div>
      </header>
      <div className="tabs" role="tablist">
        {TABS.map(([id, title]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => choose(id)}>
            {title}{id === 'alerts' && unread > 0 ? ` ${unread}` : ''}
          </button>
        ))}
      </div>
      {error && <p className="error" role="alert">{error}</p>}

      {tab === 'requests' && (
        <section>
          <h2 className="block-title">On my listings</h2>
          {incoming.length === 0 && <p className="empty-box">No one has requested your items.</p>}
          <ul className="records">
            {incoming.map((r) => (
              <li key={`in-${r.id}`}>
                <Link className="record" to={`/listing/${r.listing.id}`}>
                  <Thumb listing={r.listing} />
                  <span className="record-copy">
                    <strong>{r.listing.title}</strong>
                    <span>{r.buyer.displayName} · {money(r.listing.askingPrice)}</span>
                    <time dateTime={r.requestedAt}>Requested {stamp(r.requestedAt).full}</time>
                  </span>
                  <span className={`badge ${r.status}`}>{label(r.status)}</span>
                </Link>
              </li>
            ))}
          </ul>
          <h2 className="block-title">Sent by me</h2>
          {requests.length === 0 && <p className="empty-box">You have not requested an item. <Link to="/browse">Browse listings</Link></p>}
          <ul className="records">
            {requests.map((r) => (
              <li key={`out-${r.id}`}>
                <Link className="record" to={`/listing/${r.listing.id}`}>
                  <Thumb listing={r.listing} />
                  <span className="record-copy">
                    <strong>{r.listing.title}</strong>
                    <span>{money(r.listing.askingPrice)} · {r.listing.seller.displayName}</span>
                    <time dateTime={r.requestedAt}>Requested {stamp(r.requestedAt).full}</time>
                  </span>
                  <span className={`badge ${r.status}`}>{label(r.status)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tab === 'listings' && (
        <section>
          <div className="row between section-tools">
            <p className="meta">{listings.length === 1 ? '1 listing' : `${listings.length} listings`}</p>
            <Link className="btn btn-primary" to="/sell">List an item</Link>
          </div>
          {listings.length === 0 && <p className="empty-box">Nothing listed yet.</p>}
          <ul className="records">
            {listings.map((l) => (
              <li key={l.id}>
                <Link className="record" to={`/listing/${l.id}`}>
                  <Thumb listing={l} />
                  <span className="record-copy">
                    <strong>{l.title}</strong>
                    <span>{money(l.askingPrice)} · {label(l.itemCondition)}</span>
                    <time dateTime={l.postedAt}>Listed {stamp(l.postedAt).full}</time>
                  </span>
                  <span className={`badge ${l.saleStatus}`}>{label(l.saleStatus)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tab === 'alerts' && (
        <section>
          <div className="row between section-tools">
            <p className="meta">Email is only for a new account, a request, and an accepted request.</p>
            {unread > 0 && <button type="button" onClick={markAll}>Mark all read</button>}
          </div>
          {notifications.length === 0 && !error && <p className="empty-box">No notifications yet.</p>}
          <ul className="notes">
            {notifications.map((n) => (
              <li key={n.id} className={n.isRead ? 'note-row' : 'note-row unread'}>
                <span className="note-type">{label(n.eventType)}</span>
                <Link to={n.link} onClick={() => { if (!n.isRead) markRead(n.id); }}>{n.message}</Link>
                <time dateTime={n.createdAt}>{stamp(n.createdAt).full}</time>
                {n.isRead
                  ? <span className="badge">Read</span>
                  : <button type="button" className="text-btn" onClick={() => markRead(n.id)}>Mark read</button>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
