import React, { useState } from 'react';

export default function LoginPage({ apiClient, onAuthenticated, onBack }) {
  const [mode, setMode] = useState('login');
  const [selectedRole, setSelectedRole] = useState('ATTENDEE');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('attendee@eventpulse.ng');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const roleOptions = [
    {
      role: 'ATTENDEE',
      title: 'Attendee',
      description: 'Discover events, reserve tickets, and view receipts.',
      email: 'attendee@eventpulse.ng',
      password: 'Attendee123!',
      accent: 'border-sky-500 bg-sky-50 text-sky-700',
    },
    {
      role: 'ORGANIZER',
      title: 'Organizer',
      description: 'Manage events, tiers, refunds, exports, and summaries.',
      email: 'organizer@eventpulse.ng',
      password: 'Organizer123!',
      accent: 'border-amber-500 bg-amber-50 text-amber-700',
    },
    {
      role: 'STAFF',
      title: 'Staff',
      description: 'Control check-in, waitlists, promotions, and backend operations.',
      email: 'staff@eventpulse.ng',
      password: 'Staff123!',
      accent: 'border-violet-500 bg-violet-50 text-violet-700',
    },
  ];

  const selectRole = (option) => {
    setSelectedRole(option.role);
    setEmail(option.email);
    setPassword(option.password);
    setMode('login');
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventEvent?.();
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const session =
        mode === 'register'
          ? await apiClient.register({ name, email, password, role: 'ATTENDEE' })
          : await apiClient.login(email, password);
      if (mode === 'login' && session.user.role !== selectedRole) {
        await apiClient.logout();
        throw new Error(`This account is ${session.user.role}. Choose the matching login section.`);
      }
      onAuthenticated(session.user);
    } catch (err) {
      setError(err.message || 'Unable to authenticate.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-10">
      <div className="mx-auto w-full max-w-5xl">
        <div className="mb-8 flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-300 bg-white text-lg font-bold text-slate-700 shadow-sm hover:bg-slate-50 cursor-pointer"
            aria-label="Back to homepage"
          >
            ←
          </button>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-950 font-extrabold text-emerald-400">
              EP
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-950">EventPulse.ng</h1>
              <p className="text-sm text-slate-500">Secure role-based account access</p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          <section>
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-500">
              Choose account type
            </h2>
            <div className="grid gap-3 md:grid-cols-3">
              {roleOptions.map((option) => (
                <button
                  key={option.role}
                  type="button"
                  onClick={() => selectRole(option)}
                  className={`min-h-44 rounded-2xl border-2 p-5 text-left transition cursor-pointer ${
                    selectedRole === option.role
                      ? option.accent
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span className="mb-6 block text-xs font-extrabold uppercase tracking-wider">
                    {option.role}
                  </span>
                  <span className="block text-lg font-bold text-slate-950">{option.title}</span>
                  <span className="mt-2 block text-sm text-slate-500">{option.description}</span>
                </button>
              ))}
            </div>
          </section>

          <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex rounded-lg bg-slate-100 p-1">
              {['login', 'register'].map((item) => (
                <button
                  key={item}
                  type="button"
                  disabled={item === 'register' && selectedRole !== 'ATTENDEE'}
                  onClick={() => setMode(item)}
                  className={`flex-1 rounded-md px-3 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer ${
                    mode === item
                      ? 'bg-slate-950 text-white'
                      : 'text-slate-500'
                  }`}
                >
                  {item === 'login' ? 'Sign In' : 'Register'}
                </button>
              ))}
            </div>
            <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">
              {selectedRole} sign in
            </p>
            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === 'register' && (
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900"
            />
              )}
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900"
              />
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900"
              />
              {error && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
              >
                {loading
                  ? 'Please wait...'
                  : mode === 'login'
                    ? `Sign in as ${selectedRole}`
                    : 'Create attendee account'}
              </button>
            </form>
          </aside>
        </div>
      </div>
    </main>
  );
}
