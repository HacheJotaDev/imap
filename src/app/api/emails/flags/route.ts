import { NextResponse } from 'next/server';
import { connectAndAuthenticate, addFlags, removeFlags } from '@/lib/imap';
import { getSession } from '@/lib/session';

export async function POST(request: Request) {
  let client;

  try {
    const session = await getSession();

    if (!session.isLoggedIn || !session.email || !session.password) {
      return NextResponse.json(
        { ok: false, message: 'Not authenticated' },
        { status: 401 }
      );
    }

    const body = await request.json() as {
      folder?: string;
      uid?: string;
      action?: 'read' | 'unread' | 'flag' | 'unflag';
    };

    const { folder, uid, action } = body;

    if (!folder || !uid || !action) {
      return NextResponse.json(
        { ok: false, message: 'folder, uid, and action are required' },
        { status: 400 }
      );
    }

    client = await connectAndAuthenticate(session.email, session.password, session.imapServer || undefined);

    let success = false;

    switch (action) {
      case 'read':
        success = await addFlags(client, folder, uid, ['\\Seen']);
        break;
      case 'unread':
        success = await removeFlags(client, folder, uid, ['\\Seen']);
        break;
      case 'flag':
        success = await addFlags(client, folder, uid, ['\\Flagged']);
        break;
      case 'unflag':
        success = await removeFlags(client, folder, uid, ['\\Flagged']);
        break;
      default:
        return NextResponse.json(
          { ok: false, message: `Invalid action: ${action}` },
          { status: 400 }
        );
    }

    if (!success) {
      return NextResponse.json(
        { ok: false, message: `Failed to ${action} email` },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update flags';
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
