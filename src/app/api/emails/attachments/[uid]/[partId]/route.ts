import { NextResponse } from 'next/server';
import { connectClient, downloadAttachment } from '@/lib/imap';
import { getSession } from '@/lib/session';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ uid: string; partId: string }> }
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

    const { uid, partId } = await params;
    const { searchParams } = new URL(request.url);
    const folder = searchParams.get('folder') || session.folder || 'INBOX';

    client = await connectClient(session.email, session.password, session.imapServer || undefined);
    const attachment = await downloadAttachment(client, folder, uid, partId);

    if (!attachment) {
      return NextResponse.json(
        { ok: false, message: 'Attachment not found' },
        { status: 404 }
      );
    }

    // Return the attachment as a downloadable file
    return new Response(attachment.data, {
      headers: {
        'Content-Type': attachment.contentType,
        'Content-Disposition': `attachment; filename="${encodeURIComponent(attachment.filename)}"`,
        'Content-Length': String(attachment.data.length),
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to download attachment';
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
