import React, { useMemo, useState } from 'react';
import { Card, Input, Select, Button } from '@epcs/ui-react';
import { Link } from 'react-router-dom';

const ManagerManagement: React.FC = () => {
  const [search, setSearch] = useState('');
  const [ministry, setMinistry] = useState('');
  const [status, setStatus] = useState('');

  const ministries: string[] = [];

  const filtered = useMemo(() => {
    return [] as any[];
  }, [search, ministry, status]);

  return (
    <Card title="Event Managers">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Input placeholder="Search by name..." value={search} onChange={e => setSearch(e.target.value)} />
        <Select value={ministry} onChange={e => setMinistry(e.target.value)}>
          <option value="">All Ministries</option>
          {ministries.map(m => (
            <option key={m} value={m}>{m}</option>
          ))}
        </Select>
        <Select value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">Status</option>
          <option>Active</option>
          <option>Inactive</option>
        </Select>
        <Link to="/managers/new"><Button>Add Manager</Button></Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-gray-50 dark:bg-gray-700">
            <tr>
              <th className="p-3 font-semibold">Name</th>
              <th className="p-3 font-semibold">Email</th>
              <th className="p-3 font-semibold">Mobile</th>
              <th className="p-3 font-semibold">Ministry</th>
              <th className="p-3 font-semibold">Agency</th>
              <th className="p-3 font-semibold text-center">Assigned Events</th>
              <th className="p-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
            {/* Data to be wired to backend users-admin list; currently empty without mocks */}
          </tbody>
        </table>
        {true && (
          <div className="text-center py-10 text-gray-500 dark:text-gray-400">No managers found.</div>
        )}
      </div>
    </Card>
  );
};

export default ManagerManagement;
