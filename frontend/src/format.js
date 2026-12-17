const NAMES = {
  NEW: 'New',
  LIKE_NEW: 'Like new',
  USED: 'Used',
  WORN: 'Worn',
  AVAILABLE: 'Available',
  RESERVED: 'Reserved',
  SOLD: 'Sold',
  WITHDRAWN: 'Withdrawn',
  PENDING: 'Pending',
  ACCEPTED: 'Accepted',
  DECLINED: 'Declined',
  CLOSED: 'Closed',
  COMPLETED: 'Deal done',
  PURCHASE_REQUEST: 'Request',
  REQUEST_ACCEPTED: 'Accepted',
  REQUEST_DECLINED: 'Declined',
  REQUEST_CLOSED: 'Closed',
  SALE_COMPLETED: 'Deal done',
  MESSAGE_RECEIVED: 'Message',
  REPORT_RECEIVED: 'Report',
  REPORT_REVIEWED: 'Reviewed',
};

export const pretty = (value) => NAMES[value] || String(value || '').replaceAll('_', ' ');

export function stamp(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return { day: '', time: '', date: '', full: '', short: '' };
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const sameDay = date.toDateString() === now.toDateString();
  const day = sameDay
    ? 'Today'
    : date.toDateString() === yesterday.toDateString()
      ? 'Yesterday'
      : date.toLocaleDateString(undefined, {
          day: 'numeric',
          month: 'short',
          year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
        });
  const time = date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const dateText = date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  return { day, time, date: dateText, full: `${dateText}, ${time}`, short: sameDay ? time : day };
}

export function dealState(listing, request) {
  if (listing?.saleStatus === 'SOLD' || request?.status === 'COMPLETED') {
    return { tone: 'done', label: 'Deal done' };
  }
  if (request?.status === 'DECLINED') return { tone: 'off', label: 'Declined' };
  if (request?.status === 'CLOSED') return { tone: 'off', label: 'Closed' };
  if (listing?.saleStatus === 'WITHDRAWN') return { tone: 'off', label: 'Withdrawn' };
  if (request?.status === 'ACCEPTED' || listing?.saleStatus === 'RESERVED') {
    return { tone: 'wait', label: 'Accepted' };
  }
  if (request?.status === 'PENDING') return { tone: 'wait', label: 'Request pending' };
  return { tone: 'open', label: 'No deal yet' };
}
