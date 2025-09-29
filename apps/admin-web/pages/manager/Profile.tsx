import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MobileLayout from '../../components/layout/MobileLayout';
import { Input, Button } from '@epcs/ui-react';
import { getMyProfile, updateMyProfile, changePassword } from '../../services/profileService';
import { useNotify } from '../../components/ui/notify';
import { useGlobalError } from '../../components/ui/GlobalError';
import { getSession } from '../../services/authService';

const ManagerProfile: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
    const navigate = useNavigate();
    const notify = useNotify();
    const { show: showGlobalError } = useGlobalError();

    const [loading, setLoading] = useState(false);
    const [fullName, setFullName] = useState('');
    const [emailReadonly, setEmailReadonly] = useState('');

    // Password change state
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [passwordLoading, setPasswordLoading] = useState(false);

    useEffect(() => {
        (async () => {
            try {
                setLoading(true);
                const prof = await getMyProfile();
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

    const saveProfile = async () => {
        try {
            setLoading(true);
            await updateMyProfile({
                full_name: fullName.trim() || null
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
        <MobileLayout 
            title="Profile & Settings" 
            showBackButton 
            onBack={() => navigate('/dashboard')}
            showUserMenu
            onLogout={onLogout}
        >
            <div className="space-y-8">
                <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">My Profile</h3>
                    <div className="space-y-4 p-4 bg-white dark:bg-gray-700 rounded-lg">
                        <Input
                            label="Full Name"
                            id="fullName"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Enter your full name"
                        />
                        <Input
                            label="Email Address"
                            id="email"
                            type="email"
                            value={emailReadonly}
                            readOnly
                            placeholder="Your email (read-only)"
                        />
                        <Button
                            className="w-full"
                            onClick={saveProfile}
                            disabled={loading}
                        >
                            {loading ? 'Updating...' : 'Update Profile'}
                        </Button>
                    </div>
                </div>

                <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Change Password</h3>
                    <div className="space-y-4 p-4 bg-white dark:bg-gray-700 rounded-lg">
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
                            label="Confirm New Password"
                            id="confirmPassword"
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Confirm new password"
                        />
                        <Button
                            className="w-full"
                            onClick={handlePasswordChange}
                            disabled={passwordLoading || !newPassword || !confirmPassword}
                        >
                            {passwordLoading ? 'Updating...' : 'Update Password'}
                        </Button>
                    </div>
                </div>
            </div>
        </MobileLayout>
    );
};

export default ManagerProfile;

