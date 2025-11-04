import { NextResponse } from 'next/server';

export async function GET(
  _req: Request,
  { params }: { params: { candidateId: string } }
) {
  try {
    const backend = process.env.BACKEND_URL; // e.g. http://localhost:5000
    if (!backend) {
      return NextResponse.json({ error: 'BACKEND_URL not set' }, { status: 500 });
    }
    const r = await fetch(`${backend}/api/resume-text/${params.candidateId}`);
    const j = await r.json().catch(() => ({}));
    return NextResponse.json(j, { status: r.status });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'fetch failed' }, { status: 500 });
  }
}
