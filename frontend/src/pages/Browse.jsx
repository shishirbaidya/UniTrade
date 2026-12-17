import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { api, label } from '../api.js';
import CategoryIcon from '../components/CategoryIcon.jsx';
import ListingTile from '../components/ListingTile.jsx';

const EMPTY = { q: '', categoryId: '', min: '', max: '', condition: '' };

export default function Browse() {
  const [params, setParams] = useSearchParams();
  const [cats, setCats] = useState([]);
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [f, setF] = useState(EMPTY);
  const filters = useRef(f);
  const timer = useRef(0);
  filters.current = f;

  const fromParams = () => ({
    q: params.get('q') || '',
    categoryId: params.get('categoryId') || '',
    min: params.get('min') || '',
    max: params.get('max') || '',
    condition: params.get('condition') || '',
  });

  const write = (next) => {
    const p = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => { if (v !== '' && v != null) p.set(k, v); });
    setParams(p, { replace: true });
  };

  useEffect(() => { api('/categories').then(setCats).catch(() => setCats([])); }, []);

  useEffect(() => {
    window.clearTimeout(timer.current);
    const next = fromParams();
    setF(next);
    setLoading(true);
    setError('');
    const p = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => v && p.set(k, v));
    api('/listings?' + p)
      .then(setItems)
      .catch((x) => setError(x.message))
      .finally(() => setLoading(false));
  }, [params]);

  const setNow = (key, value) => {
    const next = { ...filters.current, [key]: value };
    setF(next);
    write(next);
  };

  const onQuery = (value) => {
    const next = { ...filters.current, q: value };
    setF(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => write(next), 250);
  };

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const activeCat = cats.find((c) => String(c.id) === String(f.categoryId));
  const hasFilters = Object.values(f).some(Boolean);

  return (
    <>
      <header className="page-head">
        <div>
          <p className="eyebrow">Marketplace</p>
          <h1>Browse</h1>
        </div>
        <p className="result-count">{loading ? 'Searching…' : items.length === 1 ? '1 listing' : `${items.length} listings`}</p>
      </header>

      <div className="cat-row" role="listbox" aria-label="Categories">
        <button type="button" aria-pressed={!f.categoryId} onClick={() => setNow('categoryId', '')}>All</button>
        {cats.map((c) => (
          <button key={c.id} type="button" aria-pressed={String(f.categoryId) === String(c.id)} onClick={() => setNow('categoryId', String(c.id))}>
            <CategoryIcon name={c.name} size={16} />
            {c.name}
          </button>
        ))}
      </div>

      <form className="filters" onSubmit={(e) => { e.preventDefault(); write(f); }} role="search">
        <div className="grow search-field">
          <label htmlFor="q">Search</label>
          <span className="input-icon">
            <Search size={16} aria-hidden="true" />
            <input id="q" placeholder="Title or keyword" value={f.q} onChange={(e) => onQuery(e.target.value)} />
          </span>
        </div>
        <div>
          <label htmlFor="cond">Condition</label>
          <select id="cond" value={f.condition} onChange={(e) => setNow('condition', e.target.value)}>
            <option value="">Any</option>
            {['NEW', 'LIKE_NEW', 'USED', 'WORN'].map((c) => <option key={c} value={c}>{label(c)}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="min">Min (Tk)</label>
          <input id="min" type="number" min="0" value={f.min} onChange={(e) => setF({ ...f, min: e.target.value })} />
        </div>
        <div>
          <label htmlFor="max">Max (Tk)</label>
          <input id="max" type="number" min="0" value={f.max} onChange={(e) => setF({ ...f, max: e.target.value })} />
        </div>
        <button className="primary" type="submit">Apply</button>
      </form>

      {hasFilters && (
        <p className="active-filters">
          {f.q && <span>Search: {f.q}</span>}
          {activeCat && <span>{activeCat.name}</span>}
          {f.condition && <span>{label(f.condition)}</span>}
          {(f.min || f.max) && <span>{f.min || '0'}–{f.max || 'any'} Tk</span>}
          <button type="button" className="text-btn" onClick={() => write(EMPTY)}><X size={14} aria-hidden="true" /> Clear</button>
        </p>
      )}

      {error && <p className="error" role="alert">{error}</p>}
      {!loading && items.length === 0 && !error && <p className="empty-box">No available items match.</p>}
      <ul className="grid">{items.map((l) => <li key={l.id}><ListingTile l={l} /></li>)}</ul>
    </>
  );
}
