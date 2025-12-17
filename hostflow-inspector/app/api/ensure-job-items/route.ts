import { NextResponse } from 'next/server';
import { z } from 'zod';
import { supabaseServer } from '../../../lib/supabaseServer';
import { HOSTFLOW_TURNOVER_TEMPLATE_V1, type ChecklistSection } from '../../../lib/templates';

const Body = z.object({ jobId: z.string().min(1) });

export async function POST(req: Request) {
  const sb = supabaseServer(true);
  const body = Body.parse(await req.json().catch(() => ({})));

  const { data: job, error: jErr } = await sb
    .from('jobs')
    .select('id,template_json')
    .eq('id', body.jobId)
    .single();

  if (jErr) return NextResponse.json({ error: jErr.message }, { status: 500 });

  const template = (Array.isArray(job.template_json) ? job.template_json : HOSTFLOW_TURNOVER_TEMPLATE_V1) as ChecklistSection[];

  const { data: existing } = await sb
    .from('job_items')
    .select('item_id')
    .eq('job_id', body.jobId);

  const existingSet = new Set((existing ?? []).map((r: any) => r.item_id));

  const toInsert: any[] = [];
  for (const section of template) {
    for (const item of section.items) {
      if (!existingSet.has(item.id)) {
        toInsert.push({
          job_id: body.jobId,
          item_id: item.id,
          section_id: section.id,
          label: item.label,
          status: 'na',
          note: null,
          photo_urls: [],
        });
      }
    }
  }

  if (toInsert.length > 0) {
    const { error } = await sb.from('job_items').insert(toInsert);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, inserted: toInsert.length });
}
