import { NextResponse } from 'next/server';
import { connectAndAuthenticate, listFolders } from '@/lib/imap';
import { getSession } from '@/lib/session';

export async function GET() {
  let client;

  try {
    const session = await getSession();

    if (!session.isLoggedIn || !session.email || !session.password) {
      return NextResponse.json(
        { ok: false, message: 'Not authenticated' },
        { status: 401 }
      );
    }

    client = await connectAndAuthenticate(session.email, session.password, session.imapServer || undefined);
    const folders = await listFolders(client);

    return NextResponse.json({
      ok: true,
      folders,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to list folders';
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
