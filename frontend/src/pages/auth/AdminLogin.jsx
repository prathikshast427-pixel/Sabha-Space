import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../../components/layout/PortalLayout';
import { Card } from '../../components/ui/Card';
import { InputField } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { useApp } from '../../context/AppContext';

export function AdminLogin() {
  const { switchRole } = useApp();
  const navigate = useNavigate();
  const [email, setEmail] = useState('meera.admin@sabhaspace.in');
  const [password, setPassword] = useState('••••••••••••');

  const handleLogin = (e) => {
    e.preventDefault();
    switchRole('admin');
    navigate('/admin');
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
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <InputField
              label="Password"
              type="password"
              icon="lock"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <Button type="submit" variant="primary" size="lg" className="w-full mt-2">
              Sign In to Governance Console
            </Button>
          </form>
        </Card>
      </div>
    </AppShell>
  );
}
