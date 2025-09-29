import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Card, Input, Button } from '@epcs/ui-react';
import LoadingButton from '../../components/ui/LoadingButton';
import { acceptInviteWithCode } from '../../services/authService';
import { GlobalErrorBanner, useGlobalError } from '../../components/ui/GlobalError';

const InviteAccept: React.FC<{ onBack: () => void; title?: string }> = ({ onBack, title = 'Accept Invitation' }) => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const { show: showGlobalError } = useGlobalError();

  // Pre-populate code from URL params
  useEffect(() => {
    const codeParam = searchParams.get('code');
    if (codeParam) {
      setCode(codeParam);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      showGlobalError({ title: 'Password mismatch', message: 'Passwords do not match', kind: 'warning' });
      return;
    }
    setLoading(true); setError(null); setSuccess(null);
    try {
      await acceptInviteWithCode({ code, name, password });
      setSuccess('Invitation accepted successfully! Redirecting to sign in...');

      // Redirect to ministry login after successful acceptance
      setTimeout(() => {
        navigate('/#/login/ministry');
      }, 2000);
    } catch (err: any) {
      const msg = err?.message || 'Failed to accept invitation';
      setError(msg);
      showGlobalError({ title: 'Invitation failed', message: msg, kind: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 p-4">
      <div className="w-full max-w-md">
        <GlobalErrorBanner />
        <Card title={title}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Invite Code"
              id="code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Enter your invitation code"
              required
            />
            <Input label="Full Name" id="name" value={name} onChange={(e) => setName(e.target.value)} required />
            <Input label="Password" id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <Input label="Confirm Password" id="confirm" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
            {error && <p className="text-red-600 text-sm">{error}</p>}
            {success && <p className="text-green-600 text-sm">{success}</p>}
            <div className="flex gap-2 justify-between">
              <Button type="button" variant="secondary" onClick={onBack}>Back</Button>
              <LoadingButton type="submit" loading={loading}>Create Account</LoadingButton>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
};

export default InviteAccept;
