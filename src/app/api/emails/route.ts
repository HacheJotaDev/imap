import { NextResponse } from 'next/server';
import { connectAndAuthenticate, fetchEmails } from '@/lib/imap';
import { getSession } from '@/lib/session';

export async function GET(request: Request) {
  let client;

  try {
    const session = await getSession();

    if (!session.isLoggedIn || !session.email || !session.password) {
      return NextResponse.json(
        { ok: false, message: 'Not authenticated' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const folder = searchParams.get('folder') || session.folder || 'INBOX';
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const search = searchParams.get('search') || '';
    const from = searchParams.get('from') || '';

    // Apply allowedFrom filter if set in session
    const effectiveFrom = session.allowedFrom || from;

    client = await connectAndAuthenticate(session.email, session.password, session.imapServer || undefined);
    const result = await fetchEmails(client, folder, {
      page,
      limit,
      search: search || undefined,
      from: effectiveFrom || undefined,
    });

    return NextResponse.json({
      ok: true,
      emails: result.emails,
      total: result.total,
      page,
      limit,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch emails';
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
