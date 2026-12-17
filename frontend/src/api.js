import { pretty } from './format.js';

export async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  const token = localStorage.getItem('token');
  if (token) headers.Authorization = `Bearer ${token}`;

  let payload;
  if (body instanceof FormData) {
    payload = body;
  } else if (body) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const res = await fetch('/api' + path, { method, headers, body: payload });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}

export const money = (n) => `Tk ${Number(n).toLocaleString()}`;
export const label = pretty;

export const NOTIFICATIONS_EVENT = 'unitrade-notifications';

export function notificationsChanged() {
  window.dispatchEvent(new Event(NOTIFICATIONS_EVENT));
}
