import { useState, type FormEvent } from 'react';
import { USERNAME_RE, type Build, type Sex } from '../shared';
import { signIn, signUp } from '../lib/store';
import { BodyChoice } from './Body';
import { Segmented } from './ui';

type Mode = 'in' | 'up';

export function Auth() {
  const [mode, setMode] = useState<Mode>('in');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [sex, setSex] = useState<Sex | null>(null);
  const [build, setBuild] = useState<Build | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const user = username.trim().toLowerCase();
    if (mode === 'up') {
      if (!name.trim()) return setError('Enter your name.');
      if (!USERNAME_RE.test(user)) return setError('Use 3 to 30 letters, numbers, dots, dashes or underscores for the username.');
      if (password.length < 8) return setError('Use at least 8 characters for the password.');
      if (!sex || !build) return setError('Choose the body you start with.');
    }
    setError('');
    setBusy(true);
    try {
      if (mode === 'up') await signUp(name, user, password, { sex: sex!, build: build! });
      else await signIn(user, password);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="auth">
      <img src="/icon.svg" width="76" height="76" alt="" />
      <h1>AuraFit</h1>
      <p className="lead">Scan the equipment. Log the work. See your weeks add up.</p>
      <form onSubmit={submit} className="card">
        <Segmented
          label="Sign in or create an account"
          value={mode}
          onChange={(m) => {
            setMode(m);
            setError('');
          }}
          options={[
            { id: 'in', label: 'Sign in' },
            { id: 'up', label: 'Create account' },
          ]}
        />
        {mode === 'up' && (
          <label>
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={40} required />
          </label>
        )}
        <label>
          Username
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} required />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'up' ? 'new-password' : 'current-password'} required />
        </label>
        {mode === 'up' && <BodyChoice sex={sex} build={build} onSex={setSex} onBuild={setBuild} />}
        {mode === 'up' && <p className="hint">Use at least 8 characters for the password. There is no password reset yet, so save it somewhere safe.</p>}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="button" disabled={busy}>
          {busy ? 'One moment…' : mode === 'up' ? 'Create account' : 'Sign in'}
        </button>
      </form>
    </main>
  );
}
