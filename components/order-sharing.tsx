'use client';
import { useState } from 'react';
import { useStore } from './store-provider';
// Client-only URL construction; no token is sent in an HTTP query string.
export function OrderSharing({
  id,
  reference,
  initialToken,
}: {
  id: string;
  reference: string;
  initialToken?: string;
}) {
  const { ar, toast, sharedTrackingEnabled } = useStore();
  const [token, setToken] = useState(initialToken || ''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const link =
    token && typeof window !== 'undefined'
      ? `${window.location.origin}/track#${new URLSearchParams({ reference, share: token })}`
      : '';
  async function manage(action: 'get' | 'regenerate' | 'revoke') {
    setBusy(true);
    setError('');
    try {
      const r = await fetch(`/api/orders/${id}/sharing`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Sharing is currently unavailable.');
      setToken(data.token || '');
      toast(
        ar
          ? action === 'revoke'
            ? 'تم تعطيل الرابط السابق'
            : 'رابط التتبع جاهز'
          : action === 'revoke'
            ? 'Previous sharing link revoked'
            : 'Tracking link ready',
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }
  if (!sharedTrackingEnabled) return null;
  return (
    <div className="order-sharing service-form">
      <h3>{ar ? 'رابط خاص لملخص الطلب' : 'Private order summary link'}</h3>
      <p>
        {ar
          ? 'من يملك الرابط يمكنه مشاهدة المنتجات والحالة فقط. لا يسمح الرابط بإلغاء الطلب.'
          : 'Anyone holding this link can view the items and status. It does not allow cancellation.'}
      </p>
      {!token ? (
        <button className="button secondary" disabled={busy} onClick={() => manage('get')}>
          {ar ? 'إنشاء رابط التتبع' : 'Get tracking link'}
        </button>
      ) : (
        <>
          <label>
            {ar ? 'رابط التتبع' : 'Tracking link'}
            <input dir="ltr" readOnly value={link} onFocus={(e) => e.target.select()} />
          </label>
          <div className="customer-cancel-actions">
            <button
              className="button primary"
              disabled={busy}
              onClick={() =>
                navigator.clipboard
                  .writeText(link)
                  .then(() => toast(ar ? 'تم نسخ الرابط' : 'Tracking link copied'))
                  .catch(() => toast(ar ? 'حدد الرابط وانسخه' : 'Select and copy the link above'))
              }
            >
              {ar ? 'نسخ رابط التتبع' : 'Copy Tracking Link'}
            </button>
            <a
              className="button secondary"
              href={`https://wa.me/?text=${encodeURIComponent(link)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {ar ? 'المشاركة عبر واتساب' : 'Share on WhatsApp'}
            </a>
          </div>
          <details>
            <summary>{ar ? 'إدارة صلاحية الرابط' : 'Manage link access'}</summary>
            <p>
              {ar
                ? 'تعطيل الرابط أو استبداله يمنع استخدام الرابط السابق.'
                : 'Revoking or replacing the link stops the previous link from working.'}
            </p>
            <button className="text-button" disabled={busy} onClick={() => manage('regenerate')}>
              {ar ? 'استبدال الرابط' : 'Replace link'}
            </button>
            {' · '}
            <button className="text-button" disabled={busy} onClick={() => manage('revoke')}>
              {ar ? 'تعطيل الرابط' : 'Revoke link'}
            </button>
          </details>
        </>
      )}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </div>
  );
}
