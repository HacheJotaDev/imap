import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';

export async function POST() {
  try {
    const session = await getSession();
    session.email = undefined;
    session.password = undefined;
    session.folder = undefined;
    session.allowedFrom = undefined;
    session.imapServer = undefined;
    session.isLoggedIn = false;
    await session.save();

    return NextResponse.json({ ok: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json(
      { ok: false, message },
      { status: 500 }
    );
  }
}
