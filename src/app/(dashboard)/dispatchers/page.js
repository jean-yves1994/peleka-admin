'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { UserPlus, Pencil, KeyRound, Ban, CheckCircle2, Search } from 'lucide-react';
import TopBar from '@/components/TopBar';
import DataTable, { FilterBar } from '@/components/DataTable';
import Pagination from '@/components/Pagination';
import Modal from '@/components/Modal';
import EmptyState from '@/components/EmptyState';
import { api, getSavedUser } from '@/lib/api';
import { relative } from '@/lib/format';

const EMPTY_FORM = { full_name: '', email: '', phone: '', password: '' };

export default function DispatchersPage() {
  const router = useRouter();
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pageSize: 20, total: 0 });
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [resetTarget, setResetTarget] = useState(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [existingIdentity, setExistingIdentity] = useState('');
  const [grantBusy, setGrantBusy] = useState(false);

  useEffect(() => {
    if (getSavedUser()?.role !== 'admin') router.replace('/dashboard');
  }, [router]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: '20' });
      if (q) params.set('q', q);
      if (status) params.set('status', status);
      const r = await api.get(`/api/admin/dispatchers?${params.toString()}`);
      setRows(r.data); setMeta(r.meta);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [page, q, status]);

  useEffect(() => { load(); }, [load]);

  const grantAccess = async (e) => {
    e.preventDefault(); setGrantBusy(true); setError(''); setNotice('');
    try {
      const value = existingIdentity.trim();
      const body = value.includes('@') ? { email: value } : { phone: value };
      const r = await api.post('/api/admin/dispatchers/grant-access', body);
      setExistingIdentity('');
      setNotice(r.data?.message || 'Dispatch access granted.');
      await load();
    } catch (e) { setError(e.message); }
    finally { setGrantBusy(false); }
  };

  const revokeAccess = async (row) => {
    if (!window.confirm('Revoke Dispatch access for ' + row.full_name + '? Their customer account will remain active.')) return;
    setError(''); setNotice('');
    try {
      await api.post('/api/admin/dispatchers/' + row.id + '/revoke-access', {});
      setNotice('Dispatch access revoked. The customer account remains active.');
      await load();
    } catch (e) { setError(e.message); }
  };

  const openCreate = () => { setEditing(null); setForm(EMPTY_FORM); setError(''); setEditorOpen(true); };
  const openEdit = (row) => { setEditing(row); setForm({ full_name: row.full_name || '', email: row.email || '', phone: row.phone || '', password: '' }); setError(''); setEditorOpen(true); };

  const save = async (e) => {
    e.preventDefault(); setSaving(true); setError(''); setNotice('');
    try {
      if (editing) await api.patch(`/api/admin/dispatchers/${editing.id}`, { full_name: form.full_name, email: form.email, phone: form.phone });
      else await api.post('/api/admin/dispatchers', form);
      setEditorOpen(false); setNotice(editing ? 'Dispatch account updated.' : 'Dispatch account created. Share the temporary password securely; the employee must change it at first login.');
      await load();
    } catch (e) { setError(e.message); }
    finally { setSaving(false); }
  };

  const setAccountStatus = async (row, action) => {
    setError(''); setNotice('');
    const verb = action === 'deactivate' ? 'deactivate' : 'reactivate';
    if (action === 'deactivate' && !window.confirm(`Deactivate ${row.full_name}? Their active sessions will be revoked.`)) return;
    try {
      await api.post(`/api/admin/dispatchers/${row.id}/${action}`, {});
      setNotice(`Dispatch account ${verb}d.`);
      await load();
    } catch (e) { setError(e.message); }
  };

  const reset = async (e) => {
    e.preventDefault(); if (!resetTarget) return;
    setResetBusy(true); setError('');
    try {
      await api.post(`/api/admin/dispatchers/${resetTarget.id}/reset-password`, { password: resetPassword });
      setResetTarget(null); setResetPassword('');
      setNotice(`Temporary password reset for ${resetTarget.full_name}. They must change it at next login.`);
      await load();
    } catch (e) { setError(e.message); }
    finally { setResetBusy(false); }
  };

  const columns = [
    { key: 'full_name', label: 'Employee', primary: true, render: r => <div><div className="font-medium">{r.full_name}</div><div className="text-xs text-ink-500">{r.email}</div></div> },
    { key: 'phone', label: 'Phone' },
    { key: 'status', label: 'Status', render: r => <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${r.status === 'active' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' : 'bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300'}`}>{r.status}</span> },
    { key: 'password', label: 'Password', render: r => r.must_change_password ? <span className="text-xs text-amber-700 dark:text-amber-300">Change required</span> : <span className="text-xs text-ink-500">Set</span> },
    { key: 'last_login_at', label: 'Last login', render: r => r.last_login_at ? relative(r.last_login_at) : 'Never' },
    { key: 'actions', label: 'Actions', align: 'right', render: r => <div className="inline-flex gap-1">
      {r.role === 'dispatcher' && <button title="Edit account" onClick={() => openEdit(r)} className="rounded-lg p-2 hover:bg-ink-100 dark:hover:bg-ink-800"><Pencil className="h-4 w-4" /></button>}
      {r.role === 'dispatcher' && <button title="Reset password" onClick={() => { setResetTarget(r); setResetPassword(''); }} className="rounded-lg p-2 hover:bg-ink-100 dark:hover:bg-ink-800"><KeyRound className="h-4 w-4" /></button>}
      {r.role === 'customer' ? <button title="Revoke Dispatch access" onClick={() => revokeAccess(r)} className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"><Ban className="h-4 w-4" /></button> : r.status === 'active'
        ? <button title="Deactivate account" onClick={() => setAccountStatus(r, 'deactivate')} className="rounded-lg p-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30"><Ban className="h-4 w-4" /></button>
        : <button title="Reactivate account" onClick={() => setAccountStatus(r, 'reactivate')} className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30"><CheckCircle2 className="h-4 w-4" /></button>}
    </div> },
  ];

  return <>
    <TopBar title="Dispatch accounts" subtitle="Create and manage employees who operate the dispatch dashboard." actions={<button onClick={openCreate} className="btn btn-primary"><UserPlus className="h-4 w-4" /> New Dispatch account</button>} />
    <div className="space-y-4 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
      {notice && <div role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200">{notice}</div>}
      {error && !editorOpen && <div role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-900/30 dark:text-rose-300">{error}</div>}
      <form onSubmit={grantAccess} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1"><label className="label">Grant Dispatch access to an existing customer</label><input className="input" value={existingIdentity} onChange={e => setExistingIdentity(e.target.value)} placeholder="Customer email address or phone number" required /></div>
        <button type="submit" disabled={grantBusy} className="btn btn-primary">{grantBusy ? 'Granting…' : 'Grant access'}</button>
        <p className="text-xs text-ink-500 sm:max-w-xs">Their customer login and account remain unchanged. They will use the same credentials for Dispatch.</p>
      </form>
      <FilterBar>
        <div className="min-w-0 flex-1 sm:min-w-[220px]"><label className="label">Search employees</label><div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" /><input className="input pl-9" placeholder="Name, email or phone…" value={q} onChange={e => { setPage(1); setQ(e.target.value); }} /></div></div>
        <div className="sm:min-w-[180px]"><label className="label">Account status</label><select className="input" value={status} onChange={e => { setPage(1); setStatus(e.target.value); }}><option value="">All accounts</option><option value="active">Active</option><option value="suspended">Deactivated</option></select></div>
      </FilterBar>
      <div className="card overflow-hidden">
        {loading ? <div className="p-8 text-sm text-ink-500">Loading Dispatch accounts…</div> : <DataTable rows={rows} columns={columns} keyField="id" empty={<EmptyState icon={UserPlus} title="No Dispatch accounts" subtitle="Create an account for an employee who manages day-to-day deliveries." action={<button onClick={openCreate} className="btn btn-primary"><UserPlus className="h-4 w-4" /> Create account</button>} />} footer={rows.length > 0 && <Pagination page={meta.page} pageSize={meta.pageSize} total={meta.total} onChange={setPage} />} />}
      </div>
    </div>

    <Modal open={editorOpen} onClose={() => !saving && setEditorOpen(false)} title={editing ? 'Edit Dispatch account' : 'Create Dispatch account'} size="lg" footer={<><button onClick={() => setEditorOpen(false)} disabled={saving} className="btn btn-ghost">Cancel</button><button form="dispatch-account-form" type="submit" disabled={saving} className="btn btn-primary">{saving ? 'Saving…' : editing ? 'Save changes' : 'Create account'}</button></>}>
      <form id="dispatch-account-form" onSubmit={save} className="space-y-3">
        {error && <div role="alert" className="rounded-lg bg-rose-50 p-2 text-sm text-rose-700">{error}</div>}
        <div><label className="label">Full name *</label><input required minLength={2} maxLength={160} className="input" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} /></div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div><label className="label">Email *</label><input required type="email" className="input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
          <div><label className="label">Phone *</label><input required className="input" placeholder="+2507…" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
        </div>
        {!editing && <div><label className="label">Temporary password *</label><input required type="password" minLength={8} autoComplete="new-password" className="input" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /><p className="mt-1 text-xs text-ink-500">At least 8 characters, including a letter and a number. The employee must change it after signing in.</p></div>}
        <p className="text-xs text-ink-500">Every Dispatch employee receives the same operational permissions. Only an Administrator can manage Dispatch accounts.</p>
      </form>
    </Modal>

    <Modal open={!!resetTarget} onClose={() => !resetBusy && setResetTarget(null)} title={resetTarget ? `Reset password · ${resetTarget.full_name}` : 'Reset password'} footer={<><button onClick={() => setResetTarget(null)} disabled={resetBusy} className="btn btn-ghost">Cancel</button><button form="dispatch-reset-form" type="submit" disabled={resetBusy} className="btn btn-primary">{resetBusy ? 'Resetting…' : 'Set temporary password'}</button></>}>
      <form id="dispatch-reset-form" onSubmit={reset} className="space-y-3">
        <p className="text-sm text-ink-600 dark:text-ink-300">The employee will be signed out of existing sessions and must change this password at next login.</p>
        <div><label className="label">New temporary password *</label><input required type="password" minLength={8} autoComplete="new-password" className="input" value={resetPassword} onChange={e => setResetPassword(e.target.value)} /><p className="mt-1 text-xs text-ink-500">At least 8 characters, including a letter and a number.</p></div>
      </form>
    </Modal>
  </>;
}
