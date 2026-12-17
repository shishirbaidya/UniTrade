import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { api, money } from '../api.js';
import { dealState, stamp } from '../format.js';
import { useAuth } from '../AuthContext.jsx';

export default function Messages() {
  const { user } = useAuth();
  const [all, setAll] = useState([]);
  const [requests, setRequests] = useState([]);
  const [sel, setSel] = useState(null);
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [err, setErr] = useState('');

  const load = () => {
    api('/messages').then(setAll).catch((x) => setErr(x.message));
    api('/requests/mine').then(setRequests).catch(() => setRequests([]));
  };
  useEffect(() => { load(); }, []);

  const threads = {};
  all.forEach((m) => {
    const other = m.sender.id === user.id ? m.recipient : m.sender;
    const key = `${m.listing.id}:${other.id}`;
    (threads[key] ??= { key, listing: m.listing, other, msgs: [] }).msgs.push(m);
  });
  const list = Object.values(threads).sort((a, b) => new Date(b.msgs.at(-1).sentAt) - new Date(a.msgs.at(-1).sentAt));
  const needle = query.trim().toLowerCase();
  const visible = needle
    ? list.filter((t) => `${t.other.displayName} ${t.listing.title} ${t.msgs.at(-1).body}`.toLowerCase().includes(needle))
    : list;
  const cur = visible.find((t) => t.key === sel) ?? visible[0] ?? null;

  const requestFor = (listingId) => requests.find((r) => r.listing.id === listingId);
  const groups = useMemo(() => {
    if (!cur) return [];
    const buckets = [];
    cur.msgs.forEach((m) => {
      const label = stamp(m.sentAt).day;
      const last = buckets.at(-1);
      if (!last || last.label !== label) buckets.push({ label, msgs: [m] });
      else last.msgs.push(m);
    });
    return buckets;
  }, [cur]);

  const send = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      await api(`/listings/${cur.listing.id}/messages`, { method: 'POST', body: { recipientId: cur.other.id, body: text } });
      setText('');
      setSel(cur.key);
      load();
    } catch (x) { setErr(x.message); }
  };

  if (list.length === 0) {
    return (
      <>
        <header className="page-head"><h1>Messages</h1></header>
        <p className="empty-box">No messages yet. Open a listing and write to the seller.</p>
      </>
    );
  }

  const deal = cur ? dealState(cur.listing, requestFor(cur.listing.id)) : null;
  const photo = cur?.listing.photos?.[0]?.imageUrl;

  return (
    <div className="inbox">
      <aside className="inbox-side">
        <div className="inbox-search">
          <Search size={16} aria-hidden="true" />
          <label htmlFor="thread-search" className="sr">Search conversations</label>
          <input id="thread-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name or item" />
        </div>
        {visible.length === 0 && <p className="empty side-empty">No matching conversation.</p>}
        <ul className="threads" aria-label="Conversations">
          {visible.map((t) => {
            const last = t.msgs.at(-1);
            const status = dealState(t.listing, requestFor(t.listing.id));
            return (
              <li key={t.key}>
                <button type="button" aria-current={cur?.key === t.key ? 'true' : undefined} onClick={() => setSel(t.key)}>
                  <span className="thread-top">
                    <strong>{t.other.displayName}</strong>
                    <time dateTime={last.sentAt}>{stamp(last.sentAt).short}</time>
                  </span>
                  <span className="thread-title">{t.listing.title}</span>
                  <span className="thread-bottom">
                    <span className="snippet">{last.sender.id === user.id ? 'You: ' : ''}{last.body}</span>
                    <span className={`badge ${status.tone}`}>{status.label}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      <section className="thread-pane">
        {!cur ? <p className="empty side-empty">No conversation matches that search.</p> : (
        <>
        <header className="thread-head">
          {photo ? <img src={photo} alt="" /> : <span className="noimg mini">No photo</span>}
          <div>
            <h1><Link to={`/listing/${cur.listing.id}`}>{cur.listing.title}</Link></h1>
            <p>{money(cur.listing.askingPrice)} · with {cur.other.displayName}</p>
          </div>
          <span className={`badge ${deal.tone}`}>{deal.label}</span>
        </header>

        <div className={`deal-strip ${deal.tone}`}>
          {deal.label === 'Deal done' && 'Sale marked complete.'}
          {deal.label === 'Accepted' && 'Request accepted. The item is reserved for a campus meetup.'}
          {deal.label === 'Request pending' && 'Request sent. Waiting on the seller.'}
          {deal.label === 'Declined' && 'The seller declined this request.'}
          {deal.label === 'Closed' && 'Another request for this item was accepted.'}
          {deal.label === 'Withdrawn' && 'The seller withdrew this listing.'}
          {deal.label === 'No deal yet' && 'No purchase request on this conversation yet.'}
        </div>

        <div className="bubbles" aria-label="Message history">
          {groups.map((group) => (
            <div key={group.label} className="day-group">
              <p className="day-label"><span>{group.label}</span></p>
              <ul>
                {group.msgs.map((m) => (
                  <li key={m.id} className={m.sender.id === user.id ? 'mine' : ''}>
                    <p>{m.body}</p>
                    <time dateTime={m.sentAt}>{stamp(m.sentAt).time}</time>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <form onSubmit={send} className="composer">
          <label htmlFor="reply" className="sr">Reply</label>
          <input id="reply" value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a message" required />
          <button className="primary" type="submit">Send</button>
        </form>
        {err && <p className="error composer-error" role="alert">{err}</p>}
        </>
        )}
      </section>
    </div>
  );
}
