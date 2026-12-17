import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, money, label } from '../api.js';
import { stamp } from '../format.js';
import { useAuth } from '../AuthContext.jsx';

export default function ListingDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [l, setL] = useState(null);
  const [requests, setRequests] = useState([]);
  const [text, setText] = useState('');
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    try {
      const listing = await api(`/listings/${id}`);
      setL(listing);
      if (user && user.id === listing.seller.id) setRequests(await api(`/listings/${id}/requests`));
    } catch (x) { setErr(x.message); }
  };
  useEffect(() => { load(); }, [id, user]);

  const act = async (fn, ok) => {
    setErr(''); setMsg('');
    try { await fn(); setMsg(ok); await load(); } catch (x) { setErr(x.message); await load(); }
  };

  if (!l) return err ? <p className="error" role="alert">{err}</p> : <p>Loading…</p>;
  const isOwner = user && user.id === l.seller.id;
  const post = (path, body) => api(path, { method: 'POST', body });

  return (
    <article className="detail">
      <div className="split">
        <div className="photos">
          {l.photos.length ? (
            <>
              <img className="photo-main" src={l.photos[0].imageUrl} alt={`Photo of ${l.title}`} />
              {l.photos.length > 1 && (
                <div className="photo-row">
                  {l.photos.slice(1).map((p) => <img key={p.id} src={p.imageUrl} alt={`Another photo of ${l.title}`} />)}
                </div>
              )}
            </>
          ) : <div className="noimg">No photo</div>}
        </div>
        <div className="detail-copy">
          <p className="eyebrow">{l.category.name}</p>
          <h1>{l.title}</h1>
          <p className="price big">{money(l.askingPrice)} <span className={`badge ${l.saleStatus}`}>{label(l.saleStatus)}</span></p>
          <dl className="facts">
            <div><dt>Condition</dt><dd>{label(l.itemCondition)}</dd></div>
            <div><dt>Category</dt><dd>{l.category.name}</dd></div>
            <div><dt>Seller</dt><dd>{l.seller.displayName}</dd></div>
            <div><dt>Posted</dt><dd>{stamp(l.postedAt).full}</dd></div>
          </dl>
          <h2 className="section-label">Description</h2>
          <p className="description">{l.description || 'No description provided.'}</p>
          {l.hidden && <p className="error">This listing is hidden from the public by an administrator.</p>}
        </div>
      </div>

      <section className="detail-actions">
        {msg && <p className="ok" role="status">{msg}</p>}
        {err && <p className="error" role="alert">{err}</p>}

        {!user && <p className="note"><Link to="/auth">Sign in</Link> with your university email to request this item or message the seller.</p>}
        {user && !user.canTrade && <p className="note">Verify your university email before you can trade. <Link to="/profile">Open profile</Link></p>}

        {user?.canTrade && !isOwner && (
          <div className="stack">
            <h2 className="section-label">Buy from {l.seller.displayName}</h2>
            {l.saleStatus === 'AVAILABLE'
              ? <button className="primary" onClick={() => act(() => post(`/listings/${id}/requests`), 'Request sent. Track it under My activity.')}>Request item</button>
              : <p className="note">This item is no longer available.</p>}

            <form className="stack" onSubmit={(e) => { e.preventDefault(); act(async () => { await post(`/listings/${id}/messages`, { recipientId: l.seller.id, body: text }); setText(''); }, 'Message sent. Continue in Messages.'); }}>
              <div className="field">
                <label htmlFor="m">Message the seller</label>
                <textarea id="m" rows="3" value={text} onChange={(e) => setText(e.target.value)} required />
              </div>
              <button type="submit">Send message</button>
            </form>

            <details className="report">
              <summary>Report this listing</summary>
              <form className="stack" onSubmit={(e) => { e.preventDefault(); act(async () => { await post(`/listings/${id}/report`, { reason }); setReason(''); }, 'Report sent to administrators.'); }}>
                <div className="field">
                  <label htmlFor="r">What is wrong with it?</label>
                  <textarea id="r" rows="3" value={reason} onChange={(e) => setReason(e.target.value)} required />
                </div>
                <button type="submit">Send report</button>
              </form>
            </details>
          </div>
        )}

        {isOwner && (
          <div className="stack">
            {l.saleStatus === 'AVAILABLE' && (
              <>
                <h2 className="section-label">Your listing</h2>
                <div className="row">
                  <Link className="btn" to={`/sell/${id}`}>Edit listing</Link>
                  <button type="button" onClick={() => act(async () => { await api(`/listings/${id}`, { method: 'DELETE' }); nav('/activity'); }, 'Withdrawn')}>Withdraw listing</button>
                </div>
              </>
            )}
            <h2 className="section-label">Purchase requests</h2>
            {requests.length === 0 && <p className="empty">No requests yet.</p>}
            <ul className="list">
              {requests.map((r) => (
                <li key={r.id} className="request-row">
                  <span>
                    <strong>{r.buyer.displayName}</strong>
                    <time dateTime={r.requestedAt}>{stamp(r.requestedAt).full}</time>
                    <span className={`badge ${r.status}`}>{label(r.status)}</span>
                  </span>
                  <span className="row">
                    {r.status === 'PENDING' && <>
                      <button className="primary" type="button" onClick={() => act(() => post(`/requests/${r.id}/accept`), 'Accepted. The item is now reserved.')}>Accept</button>
                      <button type="button" onClick={() => act(() => post(`/requests/${r.id}/decline`), 'Request declined.')}>Decline</button>
                    </>}
                    {r.status === 'ACCEPTED' && <button className="primary" type="button" onClick={() => act(() => post(`/requests/${r.id}/complete`), 'Marked as sold.')}>Mark as sold</button>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </article>
  );
}
