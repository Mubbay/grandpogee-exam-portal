'use client';
import DashboardLayout from '@/components/DashboardLayout';
import { useState, useEffect } from 'react';

export default function AdminUsers() {
  const [users, setUsers] = useState<any[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [editUser, setEditUser] = useState<any>(null);
  const [form, setForm] = useState({ username: '', email: '', password: '', fullName: '', role: 'staff', isVerified: false });
  const [editForm, setEditForm] = useState({ fullName: '', username: '', email: '', role: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState('');

  const fetchUsers = () => { fetch('/api/users').then(r => r.json()).then(d => setUsers(d.users || [])); };
  useEffect(() => { fetchUsers(); }, []);

  const addUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.username || !form.email || !form.password || !form.fullName) return;
    setLoading(true);
    const res = await fetch('/api/users', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form),
    });
    const data = await res.json();
    if (data.success) { setToast('User added!'); setShowAdd(false); setForm({ username: '', email: '', password: '', fullName: '', role: 'staff', isVerified: false }); fetchUsers(); }
    else { setToast(data.error || 'Error'); }
    setLoading(false);
  };

  const deleteUser = async (id: string, name: string) => {
    if (!confirm(`Remove ${name}?`)) return;
    await fetch('/api/users', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: id }) });
    setToast('User removed'); fetchUsers();
  };

  const verifyUser = async (id: string) => {
    await fetch('/api/users', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: id, isVerified: true }) });
    setToast('User verified'); fetchUsers();
  };

  const openEditUser = (u: any) => {
    setEditUser(u);
    setEditForm({ fullName: u.fullName, username: u.username, email: u.email, role: u.role, password: '' });
  };

  const saveEditUser = async () => {
    if (!editUser) return;
    setLoading(true);
    const updates: any = { userId: editUser.id, fullName: editForm.fullName, username: editForm.username, email: editForm.email, role: editForm.role };
    if (editForm.password) updates.password = editForm.password;
    await fetch('/api/users', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updates) });
    setToast('User updated!'); setEditUser(null); setLoading(false); fetchUsers();
  };

  return (
    <DashboardLayout>
      {toast && <div className="toast-container"><div className="toast toast-success" onClick={() => setToast('')}>✓ {toast}</div></div>}
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div><h1>Manage Users</h1><p>Add, edit, verify, and manage all staff accounts</p></div>
        <button className="btn btn-accent" onClick={() => setShowAdd(true)}>+ Add User</button>
      </div>

      {showAdd && (
        <div className="card mb-4 slide-up" style={{ maxWidth: '600px' }}>
          <h3 style={{ marginBottom: '16px' }}>Add New User</h3>
          <form onSubmit={addUser}>
            <div className="grid-2">
              <div className="form-group"><label className="form-label">Full Name</label><input className="form-input" value={form.fullName} onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Username</label><input className="form-input" value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} /></div>
            </div>
            <div className="grid-2">
              <div className="form-group"><label className="form-label">Email</label><input type="email" className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Password</label><input type="password" className="form-input" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} /></div>
            </div>
            <div className="grid-2">
              <div className="form-group"><label className="form-label">Role</label>
                <select className="form-select" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}><option value="staff">Staff</option><option value="admin">Admin</option></select>
              </div>
              <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '24px' }}>
                <input type="checkbox" id="verified" checked={form.isVerified} onChange={e => setForm(f => ({ ...f, isVerified: e.target.checked }))} />
                <label htmlFor="verified" style={{ cursor: 'pointer' }}>Mark as verified</label>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="submit" className="btn btn-accent" disabled={loading}>{loading ? <span className="loading-spinner" /> : 'Add User'}</button>
              <button type="button" className="btn btn-outline" onClick={() => setShowAdd(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Edit User Modal */}
      {editUser && (
        <div className="modal-overlay" onClick={() => setEditUser(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Edit User: {editUser.fullName}</h2><button className="modal-close" onClick={() => setEditUser(null)}>×</button></div>
            <div className="form-group"><label className="form-label">Full Name</label><input className="form-input" value={editForm.fullName} onChange={e => setEditForm(f => ({ ...f, fullName: e.target.value }))} /></div>
            <div className="grid-2">
              <div className="form-group"><label className="form-label">Username</label><input className="form-input" value={editForm.username} onChange={e => setEditForm(f => ({ ...f, username: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Email</label><input className="form-input" value={editForm.email} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} /></div>
            </div>
            <div className="grid-2">
              <div className="form-group"><label className="form-label">Role</label>
                <select className="form-select" value={editForm.role} onChange={e => setEditForm(f => ({ ...f, role: e.target.value }))}><option value="staff">Staff</option><option value="admin">Admin</option></select>
              </div>
              <div className="form-group"><label className="form-label">Reset Password</label><input type="password" className="form-input" placeholder="Leave blank to keep" value={editForm.password} onChange={e => setEditForm(f => ({ ...f, password: e.target.value }))} /></div>
            </div>
            <div className="modal-actions">
              <button className="btn btn-outline" onClick={() => setEditUser(null)}>Cancel</button>
              <button className="btn btn-accent" onClick={saveEditUser} disabled={loading}>{loading ? <span className="loading-spinner" /> : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}

      <div className="table-wrapper">
        <table className="data-table">
          <thead><tr><th>Name</th><th>Username</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id}>
                <td style={{ fontWeight: 600 }}>{u.fullName}</td>
                <td>{u.username}</td>
                <td>{u.email}</td>
                <td><span className={`badge ${u.role === 'admin' ? 'badge-info' : 'badge-warning'}`}>{u.role}</span></td>
                <td><span className={`badge ${u.isVerified ? 'badge-success' : 'badge-error'}`}>{u.isVerified ? 'Verified' : 'Unverified'}</span></td>
                <td style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                  <button className="btn btn-primary btn-sm" onClick={() => openEditUser(u)}>✏️ Edit</button>
                  {!u.isVerified && <button className="btn btn-success btn-sm" onClick={() => verifyUser(u.id)}>Verify</button>}
                  <button className="btn btn-danger btn-sm" onClick={() => deleteUser(u.id, u.fullName)}>Remove</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
}
