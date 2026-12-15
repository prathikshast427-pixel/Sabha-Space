import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../../components/layout/PortalLayout';
import { Card } from '../../components/ui/Card';
import { InputField } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { useApp } from '../../context/AppContext';

export function AdminLogin() {
  const { loginWithCredentials, logout } = useApp();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const data = await loginWithCredentials(email.trim(), password);
      if (data.user.role !== 'admin') {
        await logout();
        setErrorMsg('Access denied: This console is restricted to Administrator accounts.');
        return;
      }
      navigate('/admin');
    } catch (err) {
      setErrorMsg(err.message || 'Invalid administrator email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-md mx-auto px-gutter-md py-section">
        <Card className="flex flex-col gap-gutter-lg">
          <div className="flex flex-col items-center text-center gap-2">
            <div className="w-12 h-12 rounded-lg bg-primary text-gold-tint flex items-center justify-center border border-gold-accent/50">
              <span className="material-symbols-outlined text-[26px]">admin_panel_settings</span>
            </div>
            <h1 className="font-headline text-headline-md text-primary">Administrator Sign In</h1>
            <p className="font-body text-body-sm text-on-surface-variant">
              SabhaSpace Governance &amp; Document Verification Portal
            </p>
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-gutter-md">
            <InputField
              label="Governance Email"
              type="email"
              icon="mail"
              placeholder="admin@sabhaspace.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <InputField
              label="Password"
              type="password"
              icon="lock"
              placeholder="Enter administrator password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {errorMsg && (
              <div className="rounded-md bg-error-container text-on-error-container p-3 font-label text-label-md">
                {errorMsg}
              </div>
            )}
            <Button type="submit" variant="primary" size="lg" className="w-full mt-2" disabled={submitting}>
              {submitting ? 'Signing In...' : 'Sign In to Governance Console'}
            </Button>
          </form>
        </Card>
      </div>
    </AppShell>
  );
}
