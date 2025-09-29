import React, { useEffect, useState } from 'react';
import { Card, Input, Select, Button } from '@epcs/ui-react';
import LoadingButton from '../../components/ui/LoadingButton';
import { listMinistries } from '../../services/ministriesService';
import { inviteMinistryUser } from '../../services/ministryUsersService';
import { useNavigate } from 'react-router-dom';
import { useGlobalError } from '../../components/ui/GlobalError';

const MinistryUserForm: React.FC = () => {
  const [email, setEmail] = useState('');
  const [ministryId, setMinistryId] = useState('');
  const [ministries, setMinistries] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { show: showGlobalError } = useGlobalError();

  useEffect(() => { (async () => { try { const res = await listMinistries(); setMinistries(res.data || []); } catch { showGlobalError({ title: 'Unable to load ministries', message: 'Ministry list unavailable', kind: 'warning' }); } })(); }, []);

  const handleSave = async () => {
    if (!email || !ministryId) { setError('Email and Ministry are required'); return; }
    setLoading(true); setError(null);
    try { await inviteMinistryUser(email, ministryId); navigate('/users'); }
    catch (e: any) { const msg = e?.message || 'Failed to invite user'; setError(msg); showGlobalError({ title: 'Invitation failed', message: msg, kind: 'error' }); }
    finally { setLoading(false); }
  };

  return (
    <Card title="Create Ministry User">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input label="Email" id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Select label="Ministry" id="ministry" value={ministryId} onChange={(e) => setMinistryId(e.target.value)}>
          <option value="">Select Ministry...</option>
          {ministries.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </Select>
      </div>
      {error && <p className="text-sm text-red-600 mt-4">{error}</p>}
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" onClick={() => navigate('/users')}>Cancel</Button>
        <LoadingButton onClick={handleSave} loading={loading} disabled={!email || !ministryId}>Invite</LoadingButton>
      </div>
    </Card>
  );
};

export default MinistryUserForm;
