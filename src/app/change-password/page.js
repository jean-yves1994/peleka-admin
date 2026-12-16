'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import PelekaLogo from '@/components/PelekaLogo';
import { api, clearTokens } from '@/lib/api';

export default function ChangePasswordPage() {
  const router = useRouter();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setError('');
    if (next !== confirm) { setError('The new passwords do not match.'); return; }
    if (next.length < 8 || !/[A-Za-z]/.test(next) || !/[0-9]/.test(next)) { setError('Use at least 8 characters, including a letter and a number.'); return; }
    setSaving(true);
    try {
      await api.post('/api/me/password', { current_password: current, new_password: next });
      clearTokens();
      router.replace('/login');
    } catch (e) { setError(e.message || 'Unable to change password.'); }
    finally { setSaving(false); }
  };

  return <main className="grid min-h-screen place-items-center bg-[#EEF2F7] p-4 dark:bg-ink-950">
    <div className="w-full max-w-md rounded-2xl bg-white p-7 shadow-xl dark:bg-ink-900">
      <div className="mb-6 flex justify-center"><PelekaLogo size={76} /></div>
      <h1 className="text-xl font-bold text-ink-900 dark:text-ink-100">Change your temporary password</h1>
      <p className="mt-2 text-sm text-ink-500 dark:text-ink-400">For security, you must choose a new password before using the Dispatch dashboard.</p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <div><label className="label">Current temporary password</label><input required type="password" autoComplete="current-password" className="input" value={current} onChange={e => setCurrent(e.target.value)} /></div>
        <div><label className="label">New password</label><input required type="password" autoComplete="new-password" className="input" value={next} onChange={e => setNext(e.target.value)} /></div>
        <div><label className="label">Confirm new password</label><input required type="password" autoComplete="new-password" className="input" value={confirm} onChange={e => setConfirm(e.target.value)} /></div>
        {error && <div role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-900/30 dark:text-rose-300">{error}</div>}
        <button disabled={saving} className="btn btn-primary w-full justify-center">{saving ? 'Updating password…' : 'Update password'}</button>
      </form>
    </div>
  </main>;
}
