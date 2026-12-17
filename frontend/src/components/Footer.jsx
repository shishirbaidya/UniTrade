import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div>
          <strong>UniTrade</strong>
          <p>Student marketplace for North South University.</p>
        </div>
        <nav aria-label="Footer">
          <Link to="/browse">Browse</Link>
          <Link to="/sell">Sell</Link>
          <Link to="/auth">Sign in</Link>
        </nav>
      </div>
    </footer>
  );
}
