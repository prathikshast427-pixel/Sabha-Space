import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../../components/layout/PortalLayout';
import { Card } from '../../components/ui/Card';
import { InputField, SelectField } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { useApp } from '../../context/AppContext';

export function HostRegistrationRoleSelection() {
  const { switchRole } = useApp();
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState('owner');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [orgName, setOrgName] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    switchRole(selectedRole);
    setTimeout(() => {
      if (selectedRole === 'customer') navigate('/');
      else if (selectedRole === 'owner') navigate('/owner');
      else navigate('/manager');
    }, 900);
  };

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto px-gutter-md lg:px-page-margin py-gutter-xl flex flex-col gap-gutter-lg">
        <div>
          <span className="font-label text-label-md text-secondary">Onboarding &amp; Account Registration</span>
          <h1 className="font-headline text-headline-lg text-primary mt-1">Join SabhaSpace</h1>
          <p className="font-body text-body-md text-on-surface-variant mt-1">
            Select your role to continue. Hall Owners and Authorised Managers require verification before managing public venues.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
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

          <Card className="flex flex-col gap-gutter-md">
            <h2 className="font-title text-title-lg text-primary">Account Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <InputField
                label="Full Name"
                placeholder="e.g. Raghavendra Rao"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
              <InputField
                label="Email Address"
                type="email"
                placeholder="name@example.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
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
                  label={selectedRole === 'owner' ? 'Trust / Venue Organization Name' : 'Authorising Owner Email / Code'}
                  placeholder={selectedRole === 'owner' ? 'e.g. Sri Venkateshwara Trust' : 'owner@sabhaspace.in'}
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                />
              )}
            </div>

            {selectedRole !== 'customer' && (
              <div className="rounded-md bg-tertiary-container/60 border border-gold-accent/40 p-3 font-body text-body-sm text-on-tertiary-container">
                <strong>Prototype Notice:</strong> Do not upload real personal identity documents during prototype development. Sample verification references are used.
              </div>
            )}

            {submitted && (
              <div className="rounded-md bg-success-container text-on-success-container p-3 font-label text-label-md">
                Profile registered in prototype mode! Redirecting to your portal...
              </div>
            )}

            <div className="flex justify-end">
              <Button type="submit" variant="secondary" size="lg">
                Continue as {selectedRole === 'customer' ? 'Customer' : selectedRole === 'owner' ? 'Hall Owner' : 'Authorised Manager'}
              </Button>
            </div>
          </Card>
        </form>
      </div>
    </AppShell>
  );
}
