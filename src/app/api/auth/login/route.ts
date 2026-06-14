import { NextResponse } from 'next/server';
import { connectAndAuthenticate } from '@/lib/imap';
import { getSession } from '@/lib/session';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password, folder, allowedFrom, imapServer } = body as {
      email?: string;
      password?: string;
      folder?: string;
      allowedFrom?: string;
      imapServer?: string;
    };

    // Validate input
    if (!email || !password) {
      return NextResponse.json(
        { ok: false, message: 'Email and password are required' },
        { status: 400 }
      );
    }

    if (!email.includes('@')) {
      return NextResponse.json(
        { ok: false, message: 'Invalid email address' },
        { status: 400 }
      );
    }

    // Try to connect and authenticate
    let client;
    try {
      client = await connectAndAuthenticate(email, password, imapServer);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Authentication failed';
      return NextResponse.json(
        { ok: false, message },
        { status: 401 }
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

    // Save to session
    const session = await getSession();
    session.email = email;
    session.password = password;
    session.folder = folder || 'INBOX';
    session.allowedFrom = allowedFrom || '';
    session.imapServer = imapServer || '';
    session.isLoggedIn = true;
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
