import React, { useState } from 'react';
import { Card, Input } from '@epcs/ui-react';
import LoadingButton from '../../components/ui/LoadingButton';
import { requestPasswordReset, confirmPasswordResetWithCode } from '../../services/authService';
import { GlobalErrorBanner, useGlobalError } from '../../components/ui/GlobalError';

const PasswordReset: React.FC<{ onBack: () => void; title?: string }> = ({ onBack, title = 'Reset Password' }) => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const { show: showGlobalError } = useGlobalError();

  const [showConfirm, setShowConfirm] = useState(false);
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const onSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError(null); setSuccess(null);
    try {
      await requestPasswordReset(email);
      setSubmitted(true);
      setSuccess('Password reset email sent. Please check your inbox.');
    } catch (err: any) {
      const msg = err?.message || 'Failed to send reset email';
      setError(msg);
      showGlobalError({ title: 'Reset email failed', message: msg, kind: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const onSubmitConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      showGlobalError({ title: 'Password mismatch', message: 'Passwords do not match', kind: 'warning' });
      return;
    }
    setLoading(true); setError(null); setSuccess(null);
    try {
      await confirmPasswordResetWithCode(code, newPassword);
      setSuccess('Password updated. You can now sign in.');
    } catch (err: any) {
      const msg = err?.message || 'Failed to update password';
      setError(msg);
      showGlobalError({ title: 'Password update failed', message: msg, kind: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 p-4">
      <div className="w-full max-w-md">
        <GlobalErrorBanner />
        <Card title={title}>
          {!showConfirm ? (
            <form onSubmit={onSubmitRequest} className="space-y-4">
              <Input label="Email" id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              {error && <p className="text-red-600 text-sm">{error}</p>}
              {success && <p className="text-green-600 text-sm">{success}</p>}
              <div className="flex gap-2 justify-between">
                <Button type="button" variant="secondary" onClick={onBack}>Back</Button>
                <div className="space-x-2">
                  <Button type="button" variant="secondary" onClick={() => setShowConfirm(true)}>I have a reset code</Button>
                  <LoadingButton type="submit" loading={loading}>Send Reset Link</LoadingButton>
                </div>
              </div>
              {submitted && (
                <p className="text-xs text-gray-500">We sent a reset link to your email. Follow it to complete the reset. If you received a code, you can also complete it here.</p>
              )}
            </form>
          ) : (
            <form onSubmit={onSubmitConfirm} className="space-y-4">
              <Input label="Reset Code" id="code" value={code} onChange={(e) => setCode(e.target.value)} required />
              <Input label="New Password" id="new-password" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
              <Input label="Confirm New Password" id="confirm-password" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
              {error && <p className="text-red-600 text-sm">{error}</p>}
              {success && <p className="text-green-600 text-sm">{success}</p>}
              <div className="flex gap-2 justify-between">
                <Button type="button" variant="secondary" onClick={() => setShowConfirm(false)}>Back</Button>
                <LoadingButton type="submit" loading={loading}>Update Password</LoadingButton>
              </div>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
};

export default PasswordReset;
