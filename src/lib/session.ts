import { getIronSession, type IronSession } from 'iron-session';
import { cookies } from 'next/headers';

export interface SessionData {
  email?: string;
  password?: string;
  folder?: string;
  allowedFrom?: string;
  imapServer?: string;
  isLoggedIn: boolean;
}

const defaultSession: SessionData = {
  isLoggedIn: false,
};

export const sessionOptions = {
  password: 'complex_password_at_least_32_characters_long_for_security',
  cookieName: 'imap_session',
  cookieOptions: {
    secure: false, // since we're in dev
    httpOnly: true,
    sameSite: 'lax' as const,
    maxAge: 60 * 60 * 8, // 8 hours
  },
};

export async function getSession(): Promise<IronSession<SessionData>> {
  const cookieStore = await cookies();
  const session = await getIronSession<SessionData>(cookieStore, sessionOptions);

  if (!session.isLoggedIn) {
    Object.assign(session, { ...defaultSession });
  }

  return session;
}
