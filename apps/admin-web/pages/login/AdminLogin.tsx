import React, { useState } from 'react';
import { Card, Input } from '@epcs/ui-react';
import LoadingButton from '../../components/ui/LoadingButton';
import { signInWithEmailPassword } from '../../services/authService';
import PasswordReset from './PasswordReset';
import { GlobalErrorBanner, useGlobalError } from '../../components/ui/GlobalError';

interface AdminLoginProps {
    onLogin: () => void;
}

const AdminLogin: React.FC<AdminLoginProps> = ({ onLogin }) => {
    const [email, setEmail] = useState('admin@epcs.gov.in');
    const [password, setPassword] = useState('password123');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [showReset, setShowReset] = useState(false);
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
            showGlobalError({ title: 'Admin login failed', message: msg, kind: 'error' });
        } finally {
            setLoading(false);
        }
    };



    if (showReset) {
        return <PasswordReset onBack={() => setShowReset(false)} title="Admin Password Reset" />;
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
            <div className="w-full max-w-md">
                <GlobalErrorBanner />
                <Card title="Admin Portal Login">
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <Input label="Email" id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                        <Input label="Password" id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                        <div className="flex items-center justify-between">
                            <button type="button" onClick={() => setShowReset(true)} className="text-sm text-blue-600 hover:underline">Forgot Password?</button>
                        </div>
                        {error && <p className="text-red-600 text-sm">{error}</p>}
                        <LoadingButton type="submit" className="w-full" loading={loading}>Sign In</LoadingButton>
                    </form>
                </Card>
            </div>
        </div>
    );
};

export default AdminLogin;
