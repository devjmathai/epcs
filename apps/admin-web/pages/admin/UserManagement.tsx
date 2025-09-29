import React, { useEffect, useMemo, useState } from 'react';
import { Card, Button, Input, Select } from '@epcs/ui-react';
import { Link } from 'react-router-dom';
import { listMinistryUsers, activateMinistryUser, deactivateMinistryUser, MinistryUser } from '../../services/ministryUsersService';
import { listMinistries } from '../../services/ministriesService';
import { useGlobalError } from '../../components/ui/GlobalError';

const UserManagement: React.FC = () => {
  const [users, setUsers] = useState<MinistryUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [ministryId, setMinistryId] = useState('');
  const [ministries, setMinistries] = useState<Array<{ id: string; name: string }>>([]);
  const { show: showGlobalError } = useGlobalError();

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const res = await listMinistryUsers({ page: 1, pageSize: 100, search: search || undefined, status: (status || undefined) as any, ministryId: ministryId || undefined });
      setUsers(res.data || []);
    } catch (e: any) {
      const msg = e?.message || 'Failed to load users';
      setError(msg);
      showGlobalError({ title: 'Unable to load users', message: msg, kind: 'error' });
    }
    finally { setLoading(false); }
  };

  useEffect(() => { (async () => { try { const res = await listMinistries(); setMinistries(res.data || []); } catch { showGlobalError({ title: 'Unable to load ministries', message: 'Ministry filter list unavailable', kind: 'warning' }); } })(); }, []);
  useEffect(() => { load(); }, [search, status, ministryId]);

  const ministryName = (id: string | null) => ministries.find(m => m.id === id)?.name || '-';

  return (
    <Card title="Ministry / Department Users">
      <div className="flex justify-between items-center mb-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 w-full md:w-auto">
          <Input placeholder="Search by email" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </Select>
          <Select value={ministryId} onChange={(e) => setMinistryId(e.target.value)}>
            <option value="">All Ministries</option>
            {ministries.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </Select>
        </div>
        <Link to="/users/new"><Button>Add User</Button></Link>
      </div>
      {loading && <p className="text-sm text-gray-500 mb-2">Loading...</p>}
      {error && <p className="text-sm text-red-600 mb-2">{error}</p>}
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-gray-50 dark:bg-gray-700">
            <tr>
              <th className="p-3 font-semibold">Email</th>
              <th className="p-3 font-semibold">Ministry</th>
              <th className="p-3 font-semibold">Role</th>
              <th className="p-3 font-semibold">Status</th>
              <th className="p-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
            {users.map(u => (
              <tr key={u.userId}>
                <td className="p-3 font-medium">{u.email || '-'}</td>
                <td className="p-3">{ministryName(u.ministryId)}</td>
                <td className="p-3">{u.role}</td>
                <td className="p-3">{u.status}</td>
                <td className="p-3 text-right">
                  {u.status === 'Active' ? (
                    <Button size="sm" variant="secondary" onClick={async () => { setLoading(true); try { await deactivateMinistryUser(u.userId); await load(); } finally { setLoading(false); } }}>Deactivate</Button>
                  ) : (
                    <Button size="sm" variant="secondary" onClick={async () => { setLoading(true); try { await activateMinistryUser(u.userId); await load(); } finally { setLoading(false); } }}>Activate</Button>
                  )}
                </td>
              </tr>
            ))}
            {users.length === 0 && !loading && (
              <tr><td className="p-3" colSpan={5}>No users found</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
};

export default UserManagement;
