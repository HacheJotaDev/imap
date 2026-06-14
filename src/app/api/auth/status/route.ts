import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';

export async function GET() {
  try {
    const session = await getSession();

    if (!session.isLoggedIn || !session.email || !session.password) {
      return NextResponse.json({ ok: false });
    }

    return NextResponse.json({
      ok: true,
      email: session.email,
      folder: session.folder || 'INBOX',
      allowedFrom: session.allowedFrom || '',
      imapServer: session.imapServer || '',
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json(
      { ok: false, message },
      { status: 500 }
    );
  }
}
