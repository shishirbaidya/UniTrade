import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { api } from '../api.js';
import CategoryIcon from '../components/CategoryIcon.jsx';
import ListingTile from '../components/ListingTile.jsx';

const STEPS = [
  ['List', 'Add a photo, a price, and the condition.'],
  ['Message', 'Ask the seller about the item. Chat stays in the app.'],
  ['Request', 'The seller accepts one request and the item is reserved.'],
  ['Meet', 'Hand it over on campus. The seller marks the sale complete.'],
];

export default function Home() {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [cats, setCats] = useState([]);
  const [latest, setLatest] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    api('/categories')
      .then((items) => { if (active) setCats(items); })
      .catch((error) => { if (active) setLoadError(error.message); })
      .finally(() => { if (active) setCategoriesLoading(false); });
    api('/listings')
      .then((all) => { if (active) setLatest(all.slice(0, 8)); })
      .catch((error) => { if (active) setLoadError(error.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const search = (e) => { e.preventDefault(); nav(`/browse?q=${encodeURIComponent(q)}`); };

  return (
    <>
      <section className="landing">
        <img
          className="landing-photo"
          src="/nsu-campus.jpg"
          alt="Courtyard of North South University, Bashundhara"
          width="1600"
          height="1200"
          fetchPriority="high"
        />
        <div className="landing-copy">
          <p className="eyebrow">North South University</p>
          <h1>UniTrade</h1>
          <p className="lead">NSU students sell books, calculators, and other things they no longer need. You meet on campus and pay in person.</p>
          <form className="herosearch" onSubmit={search} role="search">
            <label htmlFor="hq" className="sr">Search items</label>
            <Search size={18} aria-hidden="true" />
            <input id="hq" placeholder="Search books, calculators, electronics" value={q} onChange={(e) => setQ(e.target.value)} />
            <button className="search-submit" type="submit">Search</button>
          </form>
          <div className="hero-actions">
            <Link className="btn btn-primary" to="/browse">Browse listings</Link>
            <Link className="btn btn-secondary" to="/sell">List an item</Link>
          </div>
        </div>
      </section>

      <section className="content-section">
        <div className="section-heading">
          <h2>Categories</h2>
        </div>
        {cats.length > 0 ? (
          <ul className="cats">
            {cats.map((c) => (
              <li key={c.id}>
                <Link to={`/browse?categoryId=${c.id}`}>
                  <CategoryIcon name={c.name} size={20} />
                  <span>{c.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty" role={categoriesLoading ? 'status' : undefined}>{categoriesLoading ? 'Loading categories…' : 'Categories are not available right now.'}</p>
        )}
      </section>

      <section className="content-section">
        <div className="section-heading">
          <h2>Latest</h2>
          <Link to="/browse">All listings</Link>
        </div>
        {loadError && <p className="error" role="alert">Could not load listings. Check that the backend is running.</p>}
        {loading && <p className="empty" role="status">Loading listings…</p>}
        {!loading && !loadError && latest.length === 0 && <p className="empty">No listings yet. <Link to="/sell">List an item.</Link></p>}
        <ul className="grid">{latest.map((l) => <li key={l.id}><ListingTile l={l} /></li>)}</ul>
      </section>

      <section className="content-section">
        <div className="section-heading">
          <h2>How a sale works</h2>
        </div>
        <ol className="steps">
          {STEPS.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}
        </ol>
      </section>
    </>
  );
}
