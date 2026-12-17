export default function PageHeader({ kicker, title, text, children }) {
  return (
    <header className="page-head">
      <div>
        {kicker && <p className="eyebrow">{kicker}</p>}
        <h1>{title}</h1>
        {text && <p>{text}</p>}
      </div>
      {children}
    </header>
  );
}
