import { NextResponse } from 'next/server';
import { connectAndAuthenticate, fetchEmailByUid, deleteEmailByUid, setFlags } from '@/lib/imap';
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

    client = await connectAndAuthenticate(session.email, session.password, session.imapServer || undefined);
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
      try {
        await client.logout();
      } catch {
        // Ignore logout errors
      }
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

    client = await connectAndAuthenticate(session.email, session.password, session.imapServer || undefined);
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
      try {
        await client.logout();
      } catch {
        // Ignore logout errors
      }
    }
  }
}

export async function PATCH(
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
    const body = await request.json() as { flags?: string[] };
    const { searchParams } = new URL(request.url);
    const folder = searchParams.get('folder') || session.folder || 'INBOX';

    if (!body.flags || !Array.isArray(body.flags)) {
      return NextResponse.json(
        { ok: false, message: 'Flags array is required' },
        { status: 400 }
      );
    }

    client = await connectAndAuthenticate(session.email, session.password, session.imapServer || undefined);
    const success = await setFlags(client, folder, uid, body.flags);

    if (!success) {
      return NextResponse.json(
        { ok: false, message: 'Failed to set flags' },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to set flags';
    return NextResponse.json(
      { ok: false, message },
      { status: 500 }
    );
  } finally {
    if (client) {
      try {
        await client.logout();
      } catch {
        // Ignore logout errors
      }
    }
  }
}
