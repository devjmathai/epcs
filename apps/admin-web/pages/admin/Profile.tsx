import React, { useEffect, useState } from 'react';
import { Card, Input, Button, Select } from '@epcs/ui-react';
import { getMyProfile, updateMyProfile, changePassword } from '../../services/profileService';
import { listMinistries } from '../../services/ministriesService';
import { useNotify } from '../../components/ui/notify';
import { useGlobalError } from '../../components/ui/GlobalError';
import { getSession } from '../../services/authService';

const AdminProfile: React.FC = () => {
  const notify = useNotify();
  const { show: showGlobalError } = useGlobalError();
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState<string>('');
  const [ministryId, setMinistryId] = useState<string>('');
  const [fullName, setFullName] = useState<string>('');
  const [ministries, setMinistries] = useState<Array<{ id: string; name: string }>>([]);
  const [emailReadonly, setEmailReadonly] = useState<string>('');

  // Password change state
  const [currentPassword, setCurrentPassword] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [passwordLoading, setPasswordLoading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const prof = await getMyProfile();
        setRole(prof?.role || '');
        setMinistryId(prof?.ministry_id || '');
        setFullName(prof?.full_name || '');
        const sess = await getSession();
        setEmailReadonly(sess?.user?.email || '');
      } catch (e: any) {
        showGlobalError({ title: 'Profile load failed', message: e?.message || 'Unable to load profile', kind: 'error' });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await listMinistries();
        setMinistries(res.data || []);
      } catch {}
    })();
  }, []);

  const saveProfile = async () => {
    try {
      setLoading(true);
      await updateMyProfile({
        full_name: fullName.trim() || null,
        role,
        ministry_id: ministryId || null
      });
      notify.success('Profile updated');
    } catch (e: any) {
      showGlobalError({ title: 'Update failed', message: e?.message || 'Could not update profile', kind: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async () => {
    if (newPassword !== confirmPassword) {
      notify.error('New passwords do not match');
      return;
    }

    if (newPassword.length < 6) {
      notify.error('Password must be at least 6 characters long');
      return;
    }

    try {
      setPasswordLoading(true);
      await changePassword(newPassword);
      notify.success('Password updated successfully');

      // Clear password fields
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (e: any) {
      showGlobalError({ title: 'Password update failed', message: e?.message || 'Could not update password', kind: 'error' });
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card title="Profile">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Full Name"
            id="fullName"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Enter your full name"
          />
          <Input label="Email" id="email" value={emailReadonly} readOnly placeholder="Your email (read-only)" />
          <Select label="Role" id="role" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">Select role...</option>
            <option value="admin">Admin</option>
            <option value="ministry">Ministry User</option>
            <option value="manager">Manager</option>
            <option value="participant">Participant</option>
          </Select>
          {(role === 'ministry' || role === 'manager') && (
            <Select label="Ministry/Department" id="ministry" value={ministryId} onChange={(e) => setMinistryId(e.target.value)}>
              <option value="">Select Ministry...</option>
              {ministries.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
            </Select>
          )}
        </div>
        <div className="mt-4 flex justify-end">
          <Button onClick={saveProfile} disabled={loading}>
            {loading ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </Card>
      <Card title="Change Password">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label="Current Password"
            id="currentPassword"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Enter current password"
          />
          <Input
            label="New Password"
            id="newPassword"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Enter new password"
          />
          <Input
            label="Confirm Password"
            id="confirmPassword"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm new password"
          />
        </div>
        <div className="mt-4 flex justify-end">
          <Button
            onClick={handlePasswordChange}
            disabled={passwordLoading || !newPassword || !confirmPassword}
          >
            {passwordLoading ? 'Updating...' : 'Update Password'}
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default AdminProfile;
