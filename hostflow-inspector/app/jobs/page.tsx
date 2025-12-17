'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '../../lib/supabaseBrowser';

type Job = {
  id: string;
  unit_name: string;
  address: string | null;
  host_email: string | null;
  scheduled_at: string | null;
  status: 'open' | 'in_progress' | 'finalized';
  score: number | null;
};

export default function JobsPage() {
  const router = useRouter();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [me, setMe] = useState<string | null>(null);

  const header = useMemo(() => {
    const open = jobs.filter(j => j.status !== 'finalized').length;
    const done = jobs.filter(j => j.status === 'finalized').length;
    return { open, done };
  }, [jobs]);

  useEffect(() => {
    (async () => {
      const { data } = await supabaseBrowser.auth.getSession();
      if (!data.session) return router.replace('/login');
      setMe(data.session.user.email ?? null);

      const { data: rows, error } = await supabaseBrowser
        .from('jobs')
        .select('id,unit_name,address,host_email,scheduled_at,status,score')
        .order('scheduled_at', { ascending: true });

      if (error) console.error(error);
      setJobs((rows ?? []) as Job[]);
      setLoading(false);
    })();
  }, [router]);

  async function signOut() {
    await supabaseBrowser.auth.signOut();
    router.replace('/login');
  }

  async function createDemo() {
    await fetch('/api/demo', { method: 'POST' });
    location.reload();
  }

  return (
    <div className="container">
      <div className="row" style={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div className="h1">Jobs</div>
          <div className="small">Open: {header.open} • Finalized: {header.done}</div>
        </div>
        <div className="row">
          <button className="btn secondary" onClick={createDemo}>Create demo job</button>
          <button className="btn secondary" onClick={signOut}>Sign out</button>
        </div>
      </div>

      <div style={{ height: 16 }} />

      {loading ? (
        <div className="card">Loading…</div>
      ) : jobs.length === 0 ? (
        <div className="card">
          No jobs yet. Click <b>Create demo job</b> to test the full flow.
        </div>
      ) : (
        <div className="row" style={{ gap: 14 }}>
          {jobs.map(j => (
            <div key={j.id} className="card" style={{ flex: '1 1 320px' }}>
              <div className="badge"><b>{j.unit_name}</b> <span className="small">• {j.status}</span></div>
              <div style={{ height: 10 }} />
              <div className="small">{j.address ?? '—'}</div>
              <div className="small">Host: {j.host_email ?? '—'}</div>
              <div className="small">Scheduled: {j.scheduled_at ? new Date(j.scheduled_at).toLocaleString() : '—'}</div>
              <div style={{ height: 12 }} />
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <button className="btn" onClick={() => router.push(`/jobs/${j.id}`)}>Open checklist</button>
                <div className="small">Score: <b>{j.score ?? '—'}</b></div>
              </div>
              {me && <div style={{ marginTop: 10 }} className="small">Signed in as: {me}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
