import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppShell } from '../../components/layout/PortalLayout';
import { Card } from '../../components/ui/Card';
import { InputField, SelectField } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { useApp } from '../../context/AppContext';

const ROLE_HOME = {
  customer: '/',
  owner: '/owner',
  manager: '/manager',
  admin: '/admin',
};

export function HostRegistrationRoleSelection() {
  const { registerAndLogin, loginWithCredentials } = useApp();
  const navigate = useNavigate();
  const [mode, setMode] = useState('register'); // 'register' | 'login'
  const [selectedRole, setSelectedRole] = useState('customer');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [orgName, setOrgName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await loginWithCredentials(email.trim(), password);
        setSubmitted(true);
        const dest = ROLE_HOME[res.user.role] || '/';
        setTimeout(() => navigate(dest), 400);
      } else {
        const payload = {
          full_name: fullName.trim(),
          email: email.trim(),
          phone: phone.trim() || null,
          password,
          city,
          ...(selectedRole === 'owner' ? { organization_name: orgName.trim() } : {}),
          ...(selectedRole === 'manager' && orgName.trim() ? { organization_name: orgName.trim() } : {}),
        };
        const res = await registerAndLogin(selectedRole, payload);
        setSubmitted(true);
        const dest = ROLE_HOME[res.user.role] || '/';
        setTimeout(() => navigate(dest), 500);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Authentication failed. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto px-gutter-md lg:px-page-margin py-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
          <div>
            <span className="font-label text-label-md text-secondary">Onboarding &amp; Account Authentication</span>
            <h1 className="font-headline text-headline-lg text-primary mt-1">
              {mode === 'register' ? 'Join SabhaSpace' : 'Sign In to SabhaSpace'}
            </h1>
            <p className="font-body text-body-md text-on-surface-variant mt-1">
              {mode === 'register'
                ? 'Select your role to create an account. Hall Owners and Authorised Managers enter verification upon signup.'
                : 'Sign in with your Customer, Hall Owner, or Authorised Manager credentials.'}
            </p>
          </div>

          <div className="inline-flex rounded-lg border border-outline-variant bg-surface-container-low p-1 self-start">
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg('');
              }}
              className={`px-4 py-2 rounded-md font-label text-label-md transition-colors ${
                mode === 'register' ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-primary'
              }`}
            >
              Register
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg('');
              }}
              className={`px-4 py-2 rounded-md font-label text-label-md transition-colors ${
                mode === 'login' ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-primary'
              }`}
            >
              Sign In
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
          {mode === 'register' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
              {[
                {
                  id: 'customer',
                  title: 'Customer',
                  icon: 'person_search',
                  desc: 'Discover verified halls, check live calendars, and submit booking requests.',
                },
                {
                  id: 'owner',
                  title: 'Hall Owner',
                  icon: 'apartment',
                  desc: 'Register community halls, submit compliance documents, and authorise managers.',
                },
                {
                  id: 'manager',
                  title: 'Authorised Hall Manager',
                  icon: 'manage_accounts',
                  desc: 'Manage assigned halls and booking approvals with explicit owner permission.',
                },
              ].map((role) => (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => setSelectedRole(role.id)}
                  className={`text-left rounded-lg p-gutter-lg border transition-all duration-state-change flex flex-col gap-gutter-sm ${
                    selectedRole === role.id
                      ? 'bg-primary-container/60 border-secondary ring-2 ring-secondary/20'
                      : 'bg-surface-container-lowest border-outline-variant hover:border-secondary'
                  }`}
                >
                  <div className="w-10 h-10 rounded-md bg-primary text-on-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-[20px]">{role.icon}</span>
                  </div>
                  <h2 className="font-title text-title-md text-primary">{role.title}</h2>
                  <p className="font-body text-body-sm text-on-surface-variant">{role.desc}</p>
                </button>
              ))}
            </div>
          )}

          <Card className="flex flex-col gap-gutter-md">
            <h2 className="font-title text-title-lg text-primary">
              {mode === 'register' ? 'Account Details' : 'Account Credentials'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              {mode === 'register' && (
                <InputField
                  label="Full Name"
                  placeholder="e.g. Raghavendra Rao"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              )}
              <InputField
                label="Email Address"
                type="email"
                placeholder="name@example.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <InputField
                label="Password"
                type="password"
                placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter your password'}
                minLength={mode === 'register' ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              {mode === 'register' && (
                <>
                  <InputField
                    label="Phone Number (Optional)"
                    placeholder="+91 98450 11234"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                  <SelectField label="Primary City" value={city} onChange={(e) => setCity(e.target.value)}>
                    <option>Bengaluru</option>
                    <option>Mumbai</option>
                    <option>Chennai</option>
                    <option>Jaipur</option>
                    <option>Pune</option>
                  </SelectField>
                  {selectedRole !== 'customer' && (
                    <InputField
                      label={selectedRole === 'owner' ? 'Trust / Venue Organization Name' : 'Trust / Organization Reference (Optional)'}
                      placeholder={selectedRole === 'owner' ? 'e.g. Sri Venkateshwara Trust' : 'e.g. Sri Venkateshwara Trust'}
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      required={selectedRole === 'owner'}
                    />
                  )}
                </>
              )}
            </div>

            {mode === 'register' && selectedRole !== 'customer' && (
              <div className="rounded-md bg-tertiary-container/60 border border-gold-accent/40 p-3 font-body text-body-sm text-on-tertiary-container">
                <strong>Prototype Notice:</strong> Do not upload real personal identity documents during prototype development. Sample verification references are used.
              </div>
            )}

            {errorMsg && (
              <div className="rounded-md bg-error-container text-on-error-container p-3 font-label text-label-md">
                {errorMsg}
              </div>
            )}

            {submitted && (
              <div className="rounded-md bg-success-container text-on-success-container p-3 font-label text-label-md">
                {mode === 'register' ? 'Account created and signed in!' : 'Signed in successfully!'} Redirecting to your portal...
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link to="/admin/login" className="font-label text-label-md text-secondary hover:underline">
                Platform Administrator? Sign in here
              </Link>
              <Button type="submit" variant="secondary" size="lg" disabled={submitting}>
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                  ? 'Sign In'
                  : `Register as ${selectedRole === 'customer' ? 'Customer' : selectedRole === 'owner' ? 'Hall Owner' : 'Authorised Manager'}`}
              </Button>
            </div>
          </Card>
        </form>
      </div>
    </AppShell>
  );
}
