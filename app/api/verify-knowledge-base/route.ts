// app/api/verify-knowledge-base/route.ts
import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const kbId = searchParams.get('id');
    if (!kbId) {
      return NextResponse.json(
        { ok: false, reason: 'missing id' },
        { status: 400 }
      );
    }

    if (!process.env.HEYGEN_API_KEY) {
      return NextResponse.json(
        { ok: false, reason: 'HEYGEN_API_KEY not set' },
        { status: 500 }
      );
    }

    const res = await fetch(
      'https://api.heygen.com/v1/streaming/knowledge_base/list',
      { headers: { 'X-Api-Key': process.env.HEYGEN_API_KEY } }
    );

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json({ ok: false, reason: data }, { status: res.status });
    }

    const list =
      data?.data?.knowledge_bases ?? data?.knowledge_bases ?? ([] as any[]);
    const found = list.some(
      (kb: any) =>
        kb?.knowledge_base_id === kbId ||
        kb?.id === kbId // some responses use `id`
    );

    return NextResponse.json({ ok: found });
  } catch (e: any) {
    return NextResponse.json(
      { ok: false, reason: e?.message || 'verify failed' },
      { status: 500 }
    );
  }
}
