import React, { useState } from 'react';
import MobileLayout from '../../components/layout/MobileLayout';
import { Input } from '@epcs/ui-react';
import LoadingButton from '../../components/ui/LoadingButton';
import { signInWithEmailPassword } from '../../services/authService';
import PasswordReset from './PasswordReset';
import { useGlobalError } from '../../components/ui/GlobalError';

const ParticipantLogin: React.FC<{ onLogin: () => void }> = ({ onLogin }) => {
    const [email, setEmail] = useState('participant@gov.in');
    const [password, setPassword] = useState('password');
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
            showGlobalError({ title: 'Participant login failed', message: msg, kind: 'error' });
        } finally {
            setLoading(false);
        }
    };

    if (showReset) {
        return <PasswordReset onBack={() => setShowReset(false)} title="Participant Password Reset" />;
    }

    return (
        <MobileLayout title="Participant Login">
            <form onSubmit={handleSubmit} className="space-y-4">
                <Input label="Email" id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                <Input label="Password" id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
                {error && <p className="text-red-600 text-sm">{error}</p>}
                <div className="flex items-center justify-between">
                    <button type="button" onClick={() => setShowReset(true)} className="text-sm text-blue-600 hover:underline">Forgot Password?</button>
                </div>
                <LoadingButton type="submit" className="w-full" loading={loading}>Continue</LoadingButton>
            </form>
        </MobileLayout>
    );
};

export default ParticipantLogin;
