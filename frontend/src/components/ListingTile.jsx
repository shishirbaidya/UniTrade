import { Link } from 'react-router-dom';
import { money, label } from '../api.js';
import { stamp } from '../format.js';

export default function ListingTile({ l }) {
  return (
    <Link to={`/listing/${l.id}`} className="tile">
      {l.photos[0] ? <img src={l.photos[0].imageUrl} alt={`Photo of ${l.title}`} /> : <div className="noimg">No photo</div>}
      <div className="tile-body">
        <p className="tile-kicker">{l.category.name}</p>
        <h3>{l.title}</h3>
        <p className="price">{money(l.askingPrice)}</p>
        <p className="meta">
          {l.saleStatus !== 'AVAILABLE' && <span className={`badge ${l.saleStatus}`}>{label(l.saleStatus)}</span>}
          {label(l.itemCondition)}
          {l.postedAt ? ` · ${stamp(l.postedAt).date}` : ''}
        </p>
      </div>
    </Link>
  );
}
