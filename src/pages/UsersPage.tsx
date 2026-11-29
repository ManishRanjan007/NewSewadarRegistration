import { useEffect, useState } from 'react';
import { hashPassword, newUser, useCurrentUser } from '../auth';
import { repo } from '../data';
import type { Role, User } from '../types';

export function UsersPage() {
  const me = useCurrentUser();
  const [users, setUsers] = useState<User[]>([]);
  const [form, setForm] = useState({ displayName: '', username: '', password: '', role: 'user' as Role });
  const [msg, setMsg] = useState('');

  const load = () => repo.listUsers().then(setUsers);
  useEffect(() => {
    load();
  }, []);

  const add = async () => {
    const username = form.username.trim().toLowerCase();
    if (!form.displayName.trim() || !username) return setMsg('Name and username are required');
    if (!/^[a-z0-9._-]+$/.test(username)) return setMsg('Username can only contain letters, numbers, . _ -');
    if (form.password.length < 6) return setMsg('Password must be at least 6 characters');
    if (await repo.findUser(username)) return setMsg(`Username "${username}" already exists`);
    await repo.saveUser(newUser(username, form.displayName.trim(), form.password, form.role));
    setForm({ displayName: '', username: '', password: '', role: 'user' });
    setMsg(`User ${username} added`);
    load();
  };

  const change = async (u: User, patch: Partial<User>, note: string) => {
    await repo.saveUser({ ...u, ...patch });
    setMsg(note);
    load();
  };

  const resetPassword = (u: User) => {
    const p = prompt(`New password for ${u.username} (min 6 characters):`);
    if (!p) return;
    if (p.length < 6) return setMsg('Password must be at least 6 characters');
    change(u, { passwordHash: hashPassword(p, u.salt) }, `Password changed for ${u.username}`);
  };

  const remove = async (u: User) => {
    if (!confirm(`Delete user ${u.username}?`)) return;
    await repo.deleteUser(u.id!);
    setMsg(`User ${u.username} deleted`);
    load();
  };

  return (
    <div className="narrow">
    <h1>User management</h1>
    <fieldset className="section">
      <legend>Users & access</legend>
      <p className="muted"><strong>Admin</strong>: everything incl. Settings, users and deleting applications. <strong>User</strong>: create, fill, review and approve applications.</p>
      <table className="list users-table">
        <thead>
          <tr><th>Name</th><th>Username</th><th>Access</th><th>Status</th><th /></tr>
        </thead>
        <tbody>
          {users.map((u) => {
            const self = u.id === me.id;
            return (
              <tr key={u.id}>
                <td>{u.displayName}{self && <span className="muted small"> (you)</span>}</td>
                <td>{u.username}</td>
                <td>
                  <select value={u.role} disabled={self} onChange={(e) => change(u, { role: e.target.value as Role }, `${u.username} is now ${e.target.value}`)}>
                    <option value="admin">Admin</option>
                    <option value="user">User</option>
                  </select>
                </td>
                <td>{u.active ? 'Active' : <span className="error">Disabled</span>}</td>
                <td className="row">
                  <button type="button" className="btn small" onClick={() => resetPassword(u)}>Reset password</button>
                  {!self && (
                    <button type="button" className="btn small" onClick={() => change(u, { active: !u.active }, `${u.username} ${u.active ? 'disabled' : 'enabled'}`)}>
                      {u.active ? 'Disable' : 'Enable'}
                    </button>
                  )}
                  {!self && <button type="button" className="btn small danger" onClick={() => remove(u)}>Delete</button>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <h3>Add user</h3>
      <div className="grid">
        <label className="field">
          <span className="field-label">Full name</span>
          <input value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} />
        </label>
        <label className="field">
          <span className="field-label">Username</span>
          <input value={form.username} autoCapitalize="none" onChange={(e) => setForm({ ...form, username: e.target.value })} />
        </label>
        <label className="field">
          <span className="field-label">Password</span>
          <input type="password" value={form.password} autoComplete="new-password" onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </label>
        <label className="field">
          <span className="field-label">Access level</span>
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
            <option value="user">User</option>
            <option value="admin">Admin (all access)</option>
          </select>
        </label>
      </div>
      <div className="row">
        <button type="button" className="btn primary" onClick={add}>Add user</button>
        {msg && <span className="muted">{msg}</span>}
      </div>
    </fieldset>
    </div>
  );
}
