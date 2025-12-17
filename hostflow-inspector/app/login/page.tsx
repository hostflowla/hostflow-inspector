'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '../../lib/supabaseBrowser';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabaseBrowser.auth.getSession();
      if (data.session) router.replace('/jobs');
    })();
  }, [router]);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    const { error } = await supabaseBrowser.auth.signInWithPassword({ email, password: pw });
    setLoading(false);
    if (error) return setErr(error.message);
    router.replace('/jobs');
  }

  return (
    <div className="container">
      <div className="card" style={{ maxWidth: 520, margin: '40px auto' }}>
        <div className="h1">HOSTFLOW Inspector</div>
        <div className="small">Checklist • Photos • Score • PDF report</div>
        <div className="hr" />
        <form onSubmit={signIn}>
          <label className="small">Email</label>
          <input className="input" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@hostflow.co" />
          <div style={{ height: 10 }} />
          <label className="small">Password</label>
          <input className="input" type="password" value={pw} onChange={e => setPw(e.target.value)} placeholder="••••••••" />
          <div style={{ height: 14 }} />
          <button className="btn" disabled={loading || !email || !pw} style={{ width: '100%' }}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
          {err && <div style={{ marginTop: 12, color: '#b00020' }}>{err}</div>}
        </form>

        <div className="hr" />
        <div className="small">
          Admin tip: create users inside Supabase Auth (Email/Password).
        </div>
      </div>
    </div>
  );
}
