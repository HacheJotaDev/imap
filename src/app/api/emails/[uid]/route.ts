import { NextResponse } from 'next/server';
import { connectClient, fetchEmailByUid, deleteEmailByUid } from '@/lib/imap';
import { getSession } from '@/lib/session';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ uid: string }> }
) {
  let client;

  try {
    const session = await getSession();

    if (!session.isLoggedIn || !session.email || !session.password) {
      return NextResponse.json(
        { ok: false, message: 'Not authenticated' },
        { status: 401 }
      );
    }

    const { uid } = await params;
    const { searchParams } = new URL(request.url);
    const folder = searchParams.get('folder') || session.folder || 'INBOX';

    client = await connectClient(session.email, session.password, session.imapServer || undefined);
    const email = await fetchEmailByUid(client, folder, uid);

    if (!email) {
      return NextResponse.json(
        { ok: false, message: 'Email not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      email,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch email';
    return NextResponse.json(
      { ok: false, message },
      { status: 500 }
    );
  } finally {
    if (client) {
      try { await client.logout(); } catch { /* ignore */ }
    }
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ uid: string }> }
) {
  let client;

  try {
    const session = await getSession();

    if (!session.isLoggedIn || !session.email || !session.password) {
      return NextResponse.json(
        { ok: false, message: 'Not authenticated' },
        { status: 401 }
      );
    }

    const { uid } = await params;
    const { searchParams } = new URL(request.url);
    const folder = searchParams.get('folder') || session.folder || 'INBOX';

    client = await connectClient(session.email, session.password, session.imapServer || undefined);
    const success = await deleteEmailByUid(client, folder, uid);

    if (!success) {
      return NextResponse.json(
        { ok: false, message: 'Failed to delete email' },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete email';
    return NextResponse.json(
      { ok: false, message },
      { status: 500 }
    );
  } finally {
    if (client) {
      try { await client.logout(); } catch { /* ignore */ }
    }
  }
}
