import React, { useState } from 'react';
import { Card, Input } from '@epcs/ui-react';
import LoadingButton from '../../components/ui/LoadingButton';
import { signInWithEmailPassword } from '../../services/authService';
import PasswordReset from './PasswordReset';
import InviteAccept from './InviteAccept';
import { GlobalErrorBanner, useGlobalError } from '../../components/ui/GlobalError';

const MinistryLogin: React.FC<{ onLogin: () => void }> = ({ onLogin }) => {
    const [email, setEmail] = useState('rajesh.k@gov.in');
    const [password, setPassword] = useState('password');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [showReset, setShowReset] = useState(false);
    const [showInviteAccept, setShowInviteAccept] = useState(false);
    const { show: showGlobalError } = useGlobalError();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            await signInWithEmailPassword(email, password);
            onLogin();
        } catch (err: any) {
            const msg = err?.message || 'Login failed';
            setError(msg);
            showGlobalError({ title: 'Ministry login failed', message: msg, kind: 'error' });
        } finally {
            setLoading(false);
        }
    };

    if (showReset) {
        return <PasswordReset onBack={() => setShowReset(false)} title="Ministry Password Reset" />;
    }
    if (showInviteAccept) {
        return <InviteAccept onBack={() => setShowInviteAccept(false)} title="Accept Ministry Invitation" />;
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
            <div className="w-full max-w-md">
                <GlobalErrorBanner />
                <Card title="Ministry User Login">
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <Input label="Email" id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                        <Input label="Password" id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                        {error && <p className="text-red-600 text-sm">{error}</p>}
                        <div className="flex items-center justify-between">
                            <button type="button" onClick={() => setShowReset(true)} className="text-sm text-blue-600 hover:underline">Forgot Password?</button>
                            <button type="button" onClick={() => setShowInviteAccept(true)} className="text-sm text-blue-600 hover:underline">Accept Invitation</button>
                        </div>
                        <LoadingButton type="submit" className="w-full" loading={loading}>Sign In</LoadingButton>
                    </form>
                </Card>
            </div>
        </div>
    );
};

export default MinistryLogin;
