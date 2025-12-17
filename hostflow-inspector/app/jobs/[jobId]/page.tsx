'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabaseBrowser } from '../../../lib/supabaseBrowser';
import { HOSTFLOW_TURNOVER_TEMPLATE_V1, type ChecklistSection } from '../../../lib/templates';

type Job = {
  id: string;
  unit_name: string;
  address: string | null;
  host_email: string | null;
  status: 'open' | 'in_progress' | 'finalized';
  score: number | null;
  report_pdf_url: string | null;
  template_json: any | null;
};

type ItemRow = {
  id: string;
  job_id: string;
  item_id: string;
  section_id: string;
  label: string;
  status: 'pass' | 'fail' | 'na';
  note: string | null;
  photo_urls: string[] | null;
  updated_at: string;
};

export default function JobPage() {
  const params = useParams<{ jobId: string }>();
  const jobId = params.jobId;
  const router = useRouter();

  const [job, setJob] = useState<Job | null>(null);
  const [items, setItems] = useState<Record<string, ItemRow>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [finalizing, setFinalizing] = useState(false);

  const template: ChecklistSection[] = useMemo(() => {
    if (job?.template_json && Array.isArray(job.template_json)) return job.template_json as ChecklistSection[];
    return HOSTFLOW_TURNOVER_TEMPLATE_V1;
  }, [job]);

  useEffect(() => {
    (async () => {
      const { data } = await supabaseBrowser.auth.getSession();
      if (!data.session) return router.replace('/login');

      const { data: j, error: jErr } = await supabaseBrowser
        .from('jobs')
        .select('id,unit_name,address,host_email,status,score,report_pdf_url,template_json')
        .eq('id', jobId)
        .single();

      if (jErr) console.error(jErr);
      setJob(j as Job);

      // Ensure job_items exist for template
      await fetch('/api/ensure-job-items', { method: 'POST', body: JSON.stringify({ jobId }) });

      const { data: rows, error: iErr } = await supabaseBrowser
        .from('job_items')
        .select('*')
        .eq('job_id', jobId);

      if (iErr) console.error(iErr);

      const map: Record<string, ItemRow> = {};
      (rows ?? []).forEach((r: any) => { map[r.item_id] = r as ItemRow; });
      setItems(map);
      setLoading(false);
    })();
  }, [jobId, router]);

  function setLocal(itemId: string, patch: Partial<ItemRow>) {
    setItems(prev => ({ ...prev, [itemId]: { ...prev[itemId], ...patch } as ItemRow }));
  }

  async function saveItem(itemId: string) {
    const row = items[itemId];
    if (!row) return;
    setSaving(s => ({ ...s, [itemId]: true }));

    const { error } = await supabaseBrowser
      .from('job_items')
      .update({
        status: row.status,
        note: row.note,
        photo_urls: row.photo_urls,
      })
      .eq('id', row.id);

    if (error) console.error(error);

    // Mark job in_progress if not finalized
    if (job?.status === 'open') {
      await supabaseBrowser.from('jobs').update({ status: 'in_progress' }).eq('id', jobId);
      setJob(j => (j ? { ...j, status: 'in_progress' } : j));
    }

    setSaving(s => ({ ...s, [itemId]: false }));
  }

  async function uploadPhoto(itemId: string, file: File) {
    const ext = file.name.split('.').pop() || 'jpg';
    const path = `${jobId}/${itemId}/${Date.now()}.${ext}`;
    const { data, error } = await supabaseBrowser.storage.from('job-photos').upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    });
    if (error) {
      alert('Upload failed: ' + error.message);
      return;
    }
    const { data: pub } = supabaseBrowser.storage.from('job-photos').getPublicUrl(data.path);
    const url = pub.publicUrl;

    const existing = items[itemId]?.photo_urls ?? [];
    setLocal(itemId, { photo_urls: [...existing, url] });
  }

  const progress = useMemo(() => {
    const all = template.flatMap(s => s.items.map(i => i.id));
    const done = all.filter(id => items[id]?.status && items[id].status !== 'na').length;
    const total = all.length;
    return { done, total };
  }, [template, items]);

  async function finalize() {
    if (!job) return;
    setFinalizing(true);
    const res = await fetch('/api/finalize', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jobId }),
    });
    const json = await res.json().catch(() => ({}));
    setFinalizing(false);
    if (!res.ok) {
      alert(json?.error ?? 'Finalize failed');
      return;
    }
    alert('Report sent ✅');
    router.refresh();
    location.reload();
  }

  if (loading) return <div className="container"><div className="card">Loading…</div></div>;
  if (!job) return <div className="container"><div className="card">Job not found.</div></div>;

  return (
    <div className="container">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div className="h1">{job.unit_name}</div>
          <div className="small">{job.address ?? '—'}</div>
          <div className="small">Host: {job.host_email ?? '—'}</div>
          <div className="small">Status: <b>{job.status}</b> • Score: <b>{job.score ?? '—'}</b></div>
          {job.report_pdf_url && (
            <div className="small">
              Report: <a href={job.report_pdf_url} target="_blank" rel="noreferrer">Open PDF</a>
            </div>
          )}
        </div>

        <div className="row">
          <button className="btn secondary" onClick={() => router.push('/jobs')}>Back</button>
          <button className="btn" onClick={finalize} disabled={finalizing || job.status === 'finalized'}>
            {finalizing ? 'Finalizing…' : 'Finalize & Send PDF'}
          </button>
        </div>
      </div>

      <div style={{ height: 10 }} />
      <div className="badge">Progress: <b>{progress.done}/{progress.total}</b></div>

      <div style={{ height: 16 }} />

      {template.map(section => (
        <div key={section.id} className="card" style={{ marginBottom: 14 }}>
          <div className="h2">{section.title}</div>
          <div className="hr" />
          {section.items.map(item => {
            const row = items[item.id];
            const busy = !!saving[item.id];
            return (
              <div key={item.id} style={{ padding: '10px 0' }}>
                <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ flex: 1, minWidth: 260 }}>
                    <b>{item.label}</b>
                    <div className="small">Item ID: {item.id}</div>
                  </div>

                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <select
                      className="select"
                      style={{ width: 140 }}
                      value={row?.status ?? 'na'}
                      onChange={e => setLocal(item.id, { status: e.target.value as any })}
                    >
                      <option value="pass">Pass</option>
                      <option value="fail">Fail</option>
                      <option value="na">N/A</option>
                    </select>

                    <button className="btn secondary" onClick={() => saveItem(item.id)} disabled={busy || !row}>
                      {busy ? 'Saving…' : 'Save'}
                    </button>
                  </div>
                </div>

                <div style={{ height: 10 }} />
                <textarea
                  className="textarea"
                  placeholder="Notes / description (required on fail)"
                  value={row?.note ?? ''}
                  onChange={e => setLocal(item.id, { note: e.target.value })}
                  rows={2}
                />

                <div style={{ height: 10 }} />
                <div className="row" style={{ alignItems: 'center', justifyContent: 'space-between' }}>
                  <div className="small">
                    Photos: <b>{(row?.photo_urls?.length ?? 0)}</b>
                  </div>
                  <label className="btn secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    + Add photo
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      style={{ display: 'none' }}
                      onChange={async e => {
                        const f = e.target.files?.[0];
                        if (f) await uploadPhoto(item.id, f);
                        e.currentTarget.value = '';
                      }}
                    />
                  </label>
                </div>

                {(row?.photo_urls?.length ?? 0) > 0 && (
                  <div className="row" style={{ marginTop: 10 }}>
                    {row.photo_urls!.slice(-4).map((u, idx) => (
                      <a key={idx} href={u} target="_blank" rel="noreferrer">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={u} alt="photo" style={{ width: 96, height: 96, objectFit: 'cover', borderRadius: 12, border: '1px solid #eee' }} />
                      </a>
                    ))}
                  </div>
                )}

                <div className="hr" />
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
