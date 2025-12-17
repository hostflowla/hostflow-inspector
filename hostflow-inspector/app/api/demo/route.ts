import { NextResponse } from 'next/server';
import { supabaseServer } from '../../../lib/supabaseServer';
import { HOSTFLOW_TURNOVER_TEMPLATE_V1 } from '../../../lib/templates';

export async function POST() {
  const sb = supabaseServer(true);
  const now = new Date();
  const scheduled = new Date(now.getTime() + 60 * 60 * 1000).toISOString();

  const { data: job, error } = await sb
    .from('jobs')
    .insert({
      unit_name: 'Demo Unit • Sunset Blvd',
      address: 'Los Angeles, CA',
      host_email: 'host@example.com',
      scheduled_at: scheduled,
      status: 'open',
      template_json: HOSTFLOW_TURNOVER_TEMPLATE_V1,
    })
    .select('id')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true, jobId: job.id });
}
