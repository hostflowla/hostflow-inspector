import { NextResponse } from 'next/server';
import { z } from 'zod';
import PDFDocument from 'pdfkit';
import { Resend } from 'resend';
import { supabaseServer } from '../../../lib/supabaseServer';
import { computeScore } from '../../../lib/scoring';

const Body = z.object({ jobId: z.string().min(1) });

function pdfBufferFromJob(args: {
  job: any;
  items: any[];
  score: { score: number; total: number; passed: number; failed: number };
}) {
  const { job, items, score } = args;

  const doc = new PDFDocument({ size: 'LETTER', margin: 40 });
  const chunks: Buffer[] = [];
  doc.on('data', (c) => chunks.push(c as Buffer));
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });

  // Header
  doc.fontSize(20).text('HOSTFLOW Turnover Report', { continued: false });
  doc.moveDown(0.3);
  doc.fontSize(10).fillColor('#555').text('Turnover • Reset • Ready');
  doc.moveDown(1);
  doc.fillColor('#111');

  doc.fontSize(12).text(`Unit: ${job.unit_name}`);
  if (job.address) doc.text(`Address: ${job.address}`);
  if (job.host_email) doc.text(`Host: ${job.host_email}`);
  doc.text(`Job ID: ${job.id}`);
  doc.text(`Generated: ${new Date().toLocaleString()}`);
  doc.moveDown(1);

  // Score box
  doc.fontSize(14).text(`Score: ${score.score}%  (Passed: ${score.passed}/${score.total})`);
  doc.moveDown(0.6);

  const failed = items.filter((i) => i.status === 'fail');
  const na = items.filter((i) => i.status === 'na');

  doc.fontSize(11).fillColor('#111').text(`Failed items: ${failed.length} • N/A items: ${na.length}`);
  doc.moveDown(1);

  // Details
  doc.fontSize(12).text('Checklist Details', { underline: true });
  doc.moveDown(0.5);

  for (const it of items) {
    const status = it.status.toUpperCase();
    doc.fontSize(10).fillColor('#111').text(`${status} — ${it.label} (${it.item_id})`);
    if (it.note) doc.fillColor('#444').text(`Note: ${it.note}`);
    if (it.photo_urls && it.photo_urls.length) {
      doc.fillColor('#444').text(`Photos:`);
      it.photo_urls.slice(0, 3).forEach((u: string) => doc.fillColor('#1a0dab').text(u, { link: u, underline: true }));
      if (it.photo_urls.length > 3) doc.fillColor('#444').text(`+ ${it.photo_urls.length - 3} more`);
    }
    doc.moveDown(0.6);
  }

  doc.moveDown(1);
  doc.fillColor('#555').fontSize(9).text('HOSTFLOW — Consistent turnovers with photo-verified reporting.', { align: 'center' });

  doc.end();
  return done;
}

export async function POST(req: Request) {
  try {
    const sb = supabaseServer(true);
    const { jobId } = Body.parse(await req.json().catch(() => ({})));

    const { data: job, error: jErr } = await sb
      .from('jobs')
      .select('*')
      .eq('id', jobId)
      .single();

    if (jErr) return NextResponse.json({ error: jErr.message }, { status: 500 });

    const { data: items, error: iErr } = await sb
      .from('job_items')
      .select('*')
      .eq('job_id', jobId)
      .order('section_id', { ascending: true });

    if (iErr) return NextResponse.json({ error: iErr.message }, { status: 500 });

    const score = computeScore(
      (items ?? []).map((r: any) => ({
        item_id: r.item_id,
        status: r.status,
        note: r.note,
        photo_urls: r.photo_urls,
      }))
    );

    const pdf = await pdfBufferFromJob({ job, items: items ?? [], score });

    // Upload PDF to storage
    const path = `${jobId}/HOSTFLOW_Turnover_Report.pdf`;
    const { error: upErr } = await sb.storage.from('job-reports').upload(path, pdf, {
      contentType: 'application/pdf',
      upsert: true,
      cacheControl: '3600',
    });

    if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 });

    const { data: pub } = sb.storage.from('job-reports').getPublicUrl(path);
    const reportUrl = pub.publicUrl;

    // Update job
    const { error: uErr } = await sb
      .from('jobs')
      .update({
        status: 'finalized',
        score: score.score,
        report_pdf_url: reportUrl,
        finalized_at: new Date().toISOString(),
      })
      .eq('id', jobId);

    if (uErr) return NextResponse.json({ error: uErr.message }, { status: 500 });

    // Email
    const hostEmail = job.host_email;
    const cc = process.env.REPORT_CC_EMAIL || '';
    const resendKey = process.env.RESEND_API_KEY || '';

    if (resendKey && hostEmail) {
      const resend = new Resend(resendKey);
      await resend.emails.send({
        from: process.env.REPORT_FROM_EMAIL || 'Hostflow <reports@yourdomain.com>',
        to: hostEmail,
        cc: cc ? [cc] : undefined,
        subject: `HOSTFLOW Report — ${job.unit_name} — ${score.score}%`,
        html: `
          <div style="font-family:Arial,sans-serif;line-height:1.5">
            <h2 style="margin:0 0 8px 0;">HOSTFLOW Turnover Report</h2>
            <p style="margin:0 0 12px 0;"><b>Unit:</b> ${job.unit_name}<br/>
            <b>Score:</b> ${score.score}% (Passed ${score.passed}/${score.total})</p>
            <p style="margin:0 0 12px 0;">
              <a href="${reportUrl}">Open PDF report</a>
            </p>
            <p style="color:#666;font-size:12px;margin:0">Turnover • Reset • Ready</p>
          </div>
        `,
      });
    }

    return NextResponse.json({ ok: true, score: score.score, reportUrl });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Unknown error' }, { status: 400 });
  }
}
