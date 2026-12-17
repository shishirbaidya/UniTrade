import { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function GoogleButton({ onCredential }) {
  const [config, setConfig] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    api('/auth/config').then((c) => { if (active) setConfig(c); }).catch(() => { if (active) setConfig({ googleClientId: '' }); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const clientId = config?.googleClientId;
    if (!clientId) return undefined;
    let cancelled = false;
    let timer = 0;

    const render = () => {
      const slot = document.getElementById('google-signin');
      if (cancelled || !slot || !window.google?.accounts?.id) return;
      slot.innerHTML = '';
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (response) => {
          if (response?.credential) onCredential(response.credential);
        },
      });
      window.google.accounts.id.renderButton(slot, {
        theme: 'outline',
        size: 'large',
        width: Math.max(slot.offsetWidth, 280),
        text: 'continue_with',
        shape: 'pill',
        logo_alignment: 'center',
      });
    };

    if (window.google?.accounts?.id) render();
    else {
      const started = Date.now();
      timer = window.setInterval(() => {
        if (window.google?.accounts?.id) {
          window.clearInterval(timer);
          render();
        } else if (Date.now() - started > 8000) {
          window.clearInterval(timer);
          if (!cancelled) setFailed(true);
        }
      }, 200);
    }
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [config, onCredential]);

  if (!config) return <p className="meta">Loading sign-in options…</p>;
  if (!config.googleClientId) {
    return <p className="note">Google sign-in is ready in the app. Add <code>GOOGLE_CLIENT_ID</code> to <code>backend/.env</code> and restart the API to turn the button on.</p>;
  }
  return (
    <div className="google-slot">
      <div id="google-signin" />
      {failed && <p className="error">Google’s sign-in script did not load. Check your connection and refresh.</p>}
      {config.googleEmailDomain
        ? <p className="hint">Use your @{config.googleEmailDomain} Google account.</p>
        : <p className="hint">Any Google account. That address receives UniTrade mail.</p>}
    </div>
  );
}
