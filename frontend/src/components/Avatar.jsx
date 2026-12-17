export default function Avatar({ user, className = '' }) {
  const name = user?.displayName || 'Student';
  if (user?.avatarUrl) {
    return <img className={`avatar ${className}`} src={user.avatarUrl} alt="" />;
  }
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'U';
  return <span className={`avatar avatar-fallback ${className}`} aria-hidden="true">{initials}</span>;
}
