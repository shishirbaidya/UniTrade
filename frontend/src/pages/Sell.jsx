import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, label } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import PageHeader from '../components/PageHeader.jsx';

export default function Sell() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [cats, setCats] = useState([]);
  const [err, setErr] = useState('');
  const [files, setFiles] = useState([]);
  const [existing, setExisting] = useState([]);
  const [f, setF] = useState({ title: '', description: '', askingPrice: '', categoryId: '', itemCondition: 'USED' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  useEffect(() => {
    api('/categories').then((c) => { setCats(c); if (!id) setF((p) => ({ ...p, categoryId: c[0]?.id ?? '' })); });
    if (id) api(`/listings/${id}`).then((l) => {
      setF({ title: l.title, description: l.description || '', askingPrice: l.askingPrice, categoryId: l.category.id, itemCondition: l.itemCondition });
      setExisting(l.photos);
    });
  }, [id]);

  const pick = (e) => {
    const chosen = [...e.target.files];
    if (chosen.length + existing.length > 5) { setErr('You can upload at most 5 photos.'); e.target.value = ''; return; }
    setErr(''); setFiles(chosen);
  };

  const submit = async (e) => {
    e.preventDefault(); setErr('');
    const fd = new FormData();
    Object.entries(f).forEach(([k, v]) => fd.append(k, v));
    files.forEach((file) => fd.append('photos', file));
    try {
      const saved = await api(id ? `/listings/${id}` : '/listings', { method: id ? 'PUT' : 'POST', body: fd });
      nav(`/listing/${saved.id}`);
    } catch (x) { setErr(x.message); }
  };

  if (!user.canTrade) return <p className="note">Verify your university email before selling. You can check your account on the profile page.</p>;
  return (
    <>
    <PageHeader
      kicker="Selling"
      title={id ? 'Edit listing' : 'Sell an item'}
      text="Photo, price, and condition. Other students can request it."
    />
    <form className="card narrow form-stack" onSubmit={submit}>
      <div className="field">
        <label htmlFor="ph">Photos</label>
        <p className="field-hint">{id ? 'Add more photos if you want. Optional.' : 'Required. JPG, PNG, or WebP, up to 5.'}</p>
        <input id="ph" type="file" accept="image/jpeg,image/png,image/webp" multiple required={!id} onChange={pick} />
        <div className="previews">
          {existing.map((p) => <img key={p.id} src={p.imageUrl} alt="Saved photo" />)}
          {files.map((file) => <img key={file.name + file.size} src={URL.createObjectURL(file)} alt={`Preview of ${file.name}`} />)}
        </div>
      </div>
      <div className="field">
        <label htmlFor="t">Title</label>
        <p className="field-hint">Book title and edition, or the calculator model.</p>
        <input id="t" value={f.title} onChange={set('title')} required />
      </div>
      <div className="field">
        <label htmlFor="c">Category</label>
        <select id="c" value={f.categoryId} onChange={set('categoryId')}>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      </div>
      <div className="field">
        <span id="co">Condition</span>
        <div className="choice-row" role="radiogroup" aria-labelledby="co">
          {['NEW', 'LIKE_NEW', 'USED', 'WORN'].map((c) => (
            <button key={c} type="button" aria-pressed={f.itemCondition === c} onClick={() => setF({ ...f, itemCondition: c })}>{label(c)}</button>
          ))}
        </div>
      </div>
      <div className="field">
        <label htmlFor="p">Asking price (Tk)</label>
        <input id="p" type="number" min="0" value={f.askingPrice} onChange={set('askingPrice')} required />
      </div>
      <div className="field">
        <label htmlFor="d">Description</label>
        <p className="field-hint">Mention wear, missing pages, or what is included.</p>
        <textarea id="d" rows="4" value={f.description} onChange={set('description')} />
      </div>
      <button className="primary">{id ? 'Save changes' : 'Publish listing'}</button>
      {err && <p className="error" role="alert">{err}</p>}
    </form>
    </>
  );
}
