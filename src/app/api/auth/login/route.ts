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

    // Try to connect and authenticate with auto-detection and fallback
    let client: Awaited<ReturnType<typeof connectAndAuthenticate>> | null = null;
    try {
      client = await connectAndAuthenticate(email, password, imapServer || undefined);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Authentication failed';

      // Provide helpful error messages
      let userMessage = message;
      if (message.includes('AUTHENTICATE') || message.includes('LOGIN')) {
        userMessage = 'Invalid email or password. If using Gmail, you need an App Password.';
      } else if (message.includes('ECONNREFUSED') || message.includes('connect')) {
        userMessage = `Could not reach IMAP server. Please check your email provider or specify a custom IMAP server. ${message}`;
      } else if (message.includes('ENOTFOUND') || message.includes('getaddrinfo')) {
        userMessage = `IMAP server not found for this domain. Please specify a custom IMAP server in advanced settings.`;
      } else if (message.includes('timeout') || message.includes('ETIMEDOUT')) {
        userMessage = 'Connection timed out. The IMAP server might be unreachable or blocking connections.';
      } else if (message.includes('Could not connect')) {
        userMessage = message;
      }

      return NextResponse.json(
        { ok: false, message: userMessage },
        { status: 401 }
      );
    } finally {
      if (client) {
        try { await client.client.logout(); } catch { /* ignore */ }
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

    return NextResponse.json({
      ok: true,
      server: client!.info.server,
      type: client!.info.type,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json(
      { ok: false, message },
      { status: 500 }
    );
  }
}
