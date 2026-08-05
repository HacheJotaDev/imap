import { ImapFlow, type FetchMessageObject, type ListResponse, type MessageStructureObject } from 'imapflow';
import { resolve4 } from 'dns/promises';

// ============================================================
// Type Definitions
// ============================================================

export interface MailboxInfo {
  name: string;
  path: string;
  total: number;
  unseen: number;
}

export interface EmailSummary {
  uid: string;
  from: string;
  fromEmail: string;
  subject: string;
  date: string;
  flags: string[];
  hasAttachments: boolean;
  snippet: string;
}

export interface EmailAttachment {
  filename: string;
  contentType: string;
  size: number;
  partId: string;
}

export interface EmailDetail extends EmailSummary {
  to: string;
  cc: string;
  html: string;
  text: string;
  attachments: EmailAttachment[];
}

export interface ConnectionInfo {
  server: string;
  type: string;
  tried: string[];
}

// ============================================================
// Known IMAP Server Configurations
// ============================================================

const KNOWN_IMAP_SERVERS: Record<string, { host: string; port?: number }> = {
  // Google
  'gmail.com': { host: 'imap.gmail.com' },
  'googlemail.com': { host: 'imap.gmail.com' },
  'google.com': { host: 'imap.gmail.com' },

  // Microsoft
  'hotmail.com': { host: 'outlook.office365.com' },
  'outlook.com': { host: 'outlook.office365.com' },
  'live.com': { host: 'outlook.office365.com' },
  'msn.com': { host: 'outlook.office365.com' },
  'office365.com': { host: 'outlook.office365.com' },

  // Yahoo
  'yahoo.com': { host: 'imap.mail.yahoo.com' },
  'yahoo.co.uk': { host: 'imap.mail.yahoo.com' },
  'yahoo.de': { host: 'imap.mail.yahoo.com' },
  'yahoo.fr': { host: 'imap.mail.yahoo.com' },
  'yahoo.it': { host: 'imap.mail.yahoo.com' },
  'yahoo.es': { host: 'imap.mail.yahoo.com' },
  'yahoo.co.jp': { host: 'imap.mail.yahoo.co.jp' },
  'yahoo.in': { host: 'imap.mail.yahoo.com' },
  'yahoobox.com': { host: 'imap.mail.yahoo.com' },

  // Apple
  'icloud.com': { host: 'imap.mail.me.com' },
  'me.com': { host: 'imap.mail.me.com' },
  'mac.com': { host: 'imap.mail.me.com' },

  // AOL
  'aol.com': { host: 'imap.aol.com' },
  'aim.com': { host: 'imap.aol.com' },

  // ProtonMail (Bridge required)
  'protonmail.com': { host: '127.0.0.1', port: 1143 },
  'proton.me': { host: '127.0.0.1', port: 1143 },
  'pm.me': { host: '127.0.0.1', port: 1143 },

  // Zoho
  'zoho.com': { host: 'imap.zoho.com' },
  'zoho.eu': { host: 'imap.zoho.eu' },
  'zohomail.com': { host: 'imap.zoho.com' },

  // Yandex
  'yandex.com': { host: 'imap.yandex.com' },
  'yandex.ru': { host: 'imap.yandex.ru' },
  'yandex.ua': { host: 'imap.yandex.ua' },
  'yandex.kz': { host: 'imap.yandex.com' },
  'narod.ru': { host: 'imap.yandex.ru' },

  // GMX
  'gmx.com': { host: 'imap.gmx.com' },
  'gmx.net': { host: 'imap.gmx.net' },
  'gmx.de': { host: 'imap.gmx.de' },
  'gmx.co.uk': { host: 'imap.gmx.co.uk' },
  'gmx.fr': { host: 'imap.gmx.fr' },
  'gmx.es': { host: 'imap.gmx.es' },

  // Mail.com
  'mail.com': { host: 'imap.mail.com' },
  'email.com': { host: 'imap.mail.com' },
  'post.com': { host: 'imap.mail.com' },
  'europe.com': { host: 'imap.mail.com' },
  'accountant.com': { host: 'imap.mail.com' },
  'consultant.com': { host: 'imap.mail.com' },
  'engineer.com': { host: 'imap.mail.com' },
  'techie.com': { host: 'imap.mail.com' },

  // Web.de
  'web.de': { host: 'imap.web.de' },

  // T-Online
  't-online.de': { host: 'imap.t-online.de' },

  // Fastmail
  'fastmail.com': { host: 'imap.fastmail.com' },
  'fastmail.fm': { host: 'imap.fastmail.com' },
  'sent.com': { host: 'imap.fastmail.com' },
  'eml.cc': { host: 'imap.fastmail.com' },

  // Migadu
  'migadu.com': { host: 'imap.migadu.com' },

  // Runbox
  'runbox.com': { host: 'imap.runbox.com' },

  // KolabNow
  'kolabnow.com': { host: 'imap.kolabnow.com' },

  // Mail.ru
  'mail.ru': { host: 'imap.mail.ru' },
  'inbox.ru': { host: 'imap.mail.ru' },
  'list.ru': { host: 'imap.mail.ru' },
  'bk.ru': { host: 'imap.mail.ru' },

  // Rambler
  'rambler.ru': { host: 'imap.rambler.ru' },

  // QQ
  'qq.com': { host: 'imap.qq.com' },
  'foxmail.com': { host: 'imap.qq.com' },

  // 163/126
  '163.com': { host: 'imap.163.com' },
  '126.com': { host: 'imap.126.com' },
  'yeah.net': { host: 'imap.yeah.net' },

  // Sina
  'sina.com': { host: 'imap.sina.com' },
  'sina.cn': { host: 'imap.sina.com' },

  // Naver
  'naver.com': { host: 'imap.naver.com' },

  // Daum/Kakao
  'daum.net': { host: 'imap.daum.net' },
  'hanmail.net': { host: 'imap.daum.net' },
  'kakao.com': { host: 'imap.daum.net' },

  // Nifty
  'nifty.com': { host: 'imap.nifty.com' },

  // Free.fr
  'free.fr': { host: 'imap.free.fr' },

  // Orange
  'orange.fr': { host: 'imap.orange.fr' },
  'wanadoo.fr': { host: 'imap.orange.fr' },

  // SFR
  'sfr.fr': { host: 'imap.sfr.fr' },
  'neuf.fr': { host: 'imap.sfr.fr' },

  // La Poste
  'laposte.net': { host: 'imap.laposte.net' },

  // Libero
  'libero.it': { host: 'imap.libero.it' },
  'iol.it': { host: 'imap.libero.it' },
  'inwind.it': { host: 'imap.libero.it' },
  'blu.it': { host: 'imap.libero.it' },

  // Tin.it / Virgilio
  'tin.it': { host: 'imap.tin.it' },
  'virgilio.it': { host: 'imap.virgilio.it' },
  'alice.it': { host: 'imap.virgilio.it' },

  // Terra
  'terra.com.br': { host: 'imap.terra.com.br' },
  'terra.es': { host: 'imap.terra.es' },

  // UOL
  'uol.com.br': { host: 'imap.uol.com.br' },

  // Bol
  'bol.com.br': { host: 'imap.bol.com.br' },

  // Onet
  'onet.pl': { host: 'imap.poczta.onet.pl' },
  'op.pl': { host: 'imap.poczta.onet.pl' },
  'wp.pl': { host: 'imap.wp.pl' },
  'o2.pl': { host: 'imap.o2.pl' },
  'interia.pl': { host: 'imap.interia.pl' },
  'gazeta.pl': { host: 'imap.gazeta.pl' },

  // Seznam
  'seznam.cz': { host: 'imap.seznam.cz' },
  'email.cz': { host: 'imap.seznam.cz' },
  'post.cz': { host: 'imap.seznam.cz' },

  // Centrum
  'centrum.cz': { host: 'imap.centrum.cz' },
  'centrum.sk': { host: 'imap.centrum.sk' },

  // Tutanota (no IMAP - will fail gracefully)
  'tutanota.com': { host: 'mail.tutanota.com' },
  'tutamail.com': { host: 'mail.tutanota.com' },
  'tuta.io': { host: 'mail.tutanota.com' },
};

// ============================================================
// MIME Decoding Utilities
// ============================================================

/**
 * Decode a single MIME encoded word like =?utf-8?B?...?= or =?utf-8?Q?...?=
 */
function decodeMimeWord(word: string): string {
  const match = word.match(/^=\?([^?]+)\?([BbQq])\?([^?]*)\?=$/);
  if (!match) return word;

  const charset = match[1].toLowerCase();
  const encoding = match[2].toUpperCase();
  const payload = match[3];

  try {
    let decoded: Buffer;
    if (encoding === 'B') {
      decoded = Buffer.from(payload, 'base64');
    } else {
      // Q-encoding: like quoted-printable but _ = space
      const fixed = payload.replace(/_/g, ' ').replace(/=([0-9A-Fa-f]{2})/g, (_, hex) =>
        String.fromCharCode(parseInt(hex, 16))
      );
      decoded = Buffer.from(fixed, 'binary');
    }
    return decodeBuffer(decoded, charset);
  } catch {
    return word;
  }
}

/**
 * Post-process decoded content: if it still looks QP-encoded, decode it.
 * This is a safety net for cases where ImapFlow and bodyStructure
 * both fail to indicate the transfer encoding.
 */
function ensureNotQuotedPrintable(content: string): string {
  if (looksLikeQuotedPrintable(content)) {
    try {
      const qpBuf = decodeQuotedPrintable(content);
      // Try to decode as UTF-8 first, then latin-1
      try {
        const decoded = qpBuf.toString('utf-8');
        if (!decoded.includes('\ufffd')) return decoded;
      } catch { /* not valid utf-8 */ }
      return qpBuf.toString('latin-1');
    } catch {
      // If QP decode fails, return original
    }
  }
  return content;
}

/**
 * Decode a Quoted-Printable encoded string to a Buffer of raw bytes.
 * Handles soft line breaks (=\r\n) and hex-encoded bytes (=XX).
 */
function decodeQuotedPrintable(input: string | Buffer): Buffer {
  const str = typeof input === 'string' ? input : input.toString('binary');
  const bytes: number[] = [];
  let i = 0;
  while (i < str.length) {
    if (str[i] === '=' && i + 1 < str.length) {
      // Soft line break: =\r\n or =\n → skip
      if (str[i + 1] === '\r' && i + 2 < str.length && str[i + 2] === '\n') {
        i += 3;
        continue;
      }
      if (str[i + 1] === '\n') {
        i += 2;
        continue;
      }
      // Hex-encoded byte: =XX
      if (i + 2 < str.length && /^[0-9A-Fa-f]{2}$/.test(str.substring(i + 1, i + 3))) {
        bytes.push(parseInt(str.substring(i + 1, i + 3), 16));
        i += 3;
        continue;
      }
    }
    // Regular character (take charCode for binary safety)
    bytes.push(str.charCodeAt(i) & 0xFF);
    i++;
  }
  return Buffer.from(bytes);
}

/**
 * Check if content appears to still be Quoted-Printable encoded.
 * Looks for patterns like =XX hex sequences that are not HTML entities.
 */
function looksLikeQuotedPrintable(content: string): boolean {
  // Count QP-encoded sequences (e.g. =C3=B1) excluding valid HTML entities (e.g. &amp;)
  const qpMatches = content.match(/=[0-9A-Fa-f]{2}/g);
  if (!qpMatches) return false;
  // If we find 3+ QP sequences, it's almost certainly still QP-encoded
  return qpMatches.length >= 3;
}

/**
 * Decode a buffer with fallback encodings (like Python version)
 * Handles: unknown-8bit, x-unknown, empty charset, and quoted-printable
 */
function decodeBuffer(buf: Buffer, suggestedCharset?: string, transferEncoding?: string): string {
  // Step 1: Decode transfer encoding if needed
  let decodedBuf = buf;
  const encLower = (transferEncoding || '').toLowerCase();
  if (encLower === 'quoted-printable') {
    // Check if the buffer still contains QP-encoded content (ImapFlow usually decodes it,
    // but some servers/parts slip through undecoded)
    const asStr = buf.toString('binary');
    if (looksLikeQuotedPrintable(asStr)) {
      decodedBuf = decodeQuotedPrintable(asStr);
    }
  }

  // Step 2: Normalize and filter bad charset names (matching Python's logic)
  let normalizedCharset = (suggestedCharset || '').trim().toLowerCase();
  if (['unknown-8bit', 'x-unknown', 'unknown', ''].includes(normalizedCharset)) {
    normalizedCharset = '';
  }

  const encodings = [normalizedCharset, 'utf-8', 'latin-1', 'cp1252'].filter(
    (e): e is string => typeof e === 'string' && e.length > 0
  );

  // Remove duplicates while preserving order
  const uniqueEncodings = [...new Set(encodings)];

  for (const enc of uniqueEncodings) {
    try {
      const decoded = decodedBuf.toString(enc as BufferEncoding);
      // cp1252 is our last resort, always accept it
      if (!decoded.includes('\ufffd') || enc === 'cp1252') {
        return decoded;
      }
    } catch {
      continue;
    }
  }
  return decodedBuf.toString('latin-1');
}

/**
 * Decode MIME encoded words in a header value
 * Handles multiple encoded words and mixed encoded/plain text
 */
function decodeMimeHeader(header: string): string {
  if (!header) return '';

  let result = header;

  // Replace MIME encoded words
  result = result.replace(/=\?[^?]+\?[BbQq]\?[^?]*\?=/g, (match) => decodeMimeWord(match));

  return result.trim();
}

// ============================================================
// IMAP Server Resolution (matching Python's auto-detect logic)
// ============================================================

/**
 * Get the domain from an email address
 */
function getDomain(email: string): string {
  return email.split('@')[1]?.toLowerCase().trim() || '';
}

/**
 * Detect the IMAP type based on the email domain
 */
export function detectImapType(email: string): 'gmail' | 'outlook' | 'yahoo' | 'icloud' | 'known' | 'hosting' | 'unknown' {
  const domain = getDomain(email);
  if (!domain) return 'unknown';

  if (['gmail.com', 'googlemail.com', 'google.com'].includes(domain)) return 'gmail';
  if (['hotmail.com', 'outlook.com', 'live.com', 'msn.com', 'office365.com'].includes(domain)) return 'outlook';
  if (domain.includes('yahoo')) return 'yahoo';
  if (['icloud.com', 'me.com', 'mac.com'].includes(domain)) return 'icloud';
  if (KNOWN_IMAP_SERVERS[domain]) return 'known';

  return 'unknown';
}

/**
 * Resolve the IMAP server for an email address.
 * This function mirrors the Python version's logic:
 * 1. Check known providers map
 * 2. Try DNS resolution for imap.domain
 * 3. Fallback to mail.domain
 */
export async function resolveImapServer(email: string, customServer?: string): Promise<{ hosts: string[]; type: string }> {
  const domain = getDomain(email);
  if (!domain) return { hosts: ['localhost'], type: 'unknown' };

  // If user provided a custom server, use it directly
  if (customServer && customServer.trim()) {
    return { hosts: [customServer.trim()], type: 'custom' };
  }

  // Step 1: Check known providers
  const known = KNOWN_IMAP_SERVERS[domain];
  if (known) {
    const type = detectImapType(email);
    return { hosts: [known.host], type };
  }

  // Step 2: Try DNS resolution for imap.domain (like Python's socket.gethostbyname)
  const candidates: string[] = [];
  const tried: string[] = [];

  // Try imap.domain first
  const imapSubdomain = `imap.${domain}`;
  tried.push(imapSubdomain);
  try {
    await resolve4(imapSubdomain);
    candidates.push(imapSubdomain);
  } catch {
    // imap.domain doesn't resolve
  }

  // Try mail.domain
  const mailSubdomain = `mail.${domain}`;
  tried.push(mailSubdomain);
  try {
    await resolve4(mailSubdomain);
    // Only add if imap.domain didn't resolve
    if (candidates.length === 0) {
      candidates.push(mailSubdomain);
    }
  } catch {
    // mail.domain doesn't resolve either
  }

  // If DNS resolved something, use it
  if (candidates.length > 0) {
    return { hosts: candidates, type: 'hosting' };
  }

  // Step 3: Final fallback - try both imap.domain and mail.domain as IMAP hosts
  // Even if DNS didn't resolve from this machine, the server might still be reachable
  return { hosts: [imapSubdomain, mailSubdomain], type: 'fallback' };
}

// ============================================================
// IMAP Client Creation & Connection (with fallback)
// ============================================================

const CONNECT_TIMEOUT = 15_000; // 15 seconds

/**
 * Create an ImapFlow client instance for a specific server
 */
function createClientForServer(email: string, password: string, host: string, port?: number, tls?: { rejectUnauthorized?: boolean }): ImapFlow {
  const isProtonBridge = host === '127.0.0.1';

  return new ImapFlow({
    host,
    port: port || (isProtonBridge ? 1143 : 993),
    secure: !isProtonBridge,
    auth: {
      user: email,
      pass: password,
    },
    logger: false,
    connectTimeout: CONNECT_TIMEOUT,
    greetingTimeout: CONNECT_TIMEOUT,
    tls: tls?.rejectUnauthorized === false ? { rejectUnauthorized: false } : undefined,
  });
}

/**
 * Connect to an IMAP server with automatic fallback.
 * Mirrors the Python version: try detected server, then fallbacks.
 * Returns the connected client and connection info.
 */
export async function connectAndAuthenticate(
  email: string,
  password: string,
  customServer?: string
): Promise<{ client: ImapFlow; info: ConnectionInfo }> {
  const resolution = await resolveImapServer(email, customServer);
  const tried: string[] = [];
  let lastError: Error | null = null;

  for (const host of resolution.hosts) {
    tried.push(host);
    const known = Object.entries(KNOWN_IMAP_SERVERS).find(([, v]) => v.host === host);
    const port = known?.[1]?.port;

    // First attempt: strict TLS
    const client = createClientForServer(email, password, host, port);

    try {
      await client.connect();
      return {
        client,
        info: {
          server: host,
          type: resolution.type,
          tried,
        },
      };
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      lastError = err instanceof Error ? err : new Error(errMsg);
      try { await client.logout(); } catch { /* ignore */ }

      // If it's a certificate error, retry with relaxed TLS
      // This handles shared hosting (OVH, etc.) where the cert doesn't match the IMAP hostname
      const isCertError = /certificate|CERT_ALTNAME_INVALID|Hostname.*does not match|self.signed/i.test(errMsg);
      if (isCertError) {
        const relaxedClient = createClientForServer(email, password, host, port, { rejectUnauthorized: false });
        try {
          await relaxedClient.connect();
          return {
            client: relaxedClient,
            info: {
              server: host,
              type: resolution.type,
              tried,
            },
          };
        } catch (relaxedErr) {
          lastError = relaxedErr instanceof Error ? relaxedErr : new Error(String(relaxedErr));
          try { await relaxedClient.logout(); } catch { /* ignore */ }
        }
      }

      continue;
    }
  }

  throw new Error(
    `Could not connect to any IMAP server for ${email}. Tried: ${tried.join(', ')}. Last error: ${lastError?.message || 'Unknown error'}`
  );
}

/**
 * Helper that returns just the client (for backward compatibility with API routes)
 */
export async function connectClient(
  email: string,
  password: string,
  customServer?: string
): Promise<ImapFlow> {
  const { client } = await connectAndAuthenticate(email, password, customServer);
  return client;
}

// ============================================================
// Folder Operations
// ============================================================

/**
 * List all mailboxes/folders
 */
export async function listFolders(client: ImapFlow): Promise<MailboxInfo[]> {
  const folders = await client.list({
    statusQuery: {
      messages: true,
      unseen: true,
    },
  });

  return folders
    .filter((f: ListResponse) => f.listed || f.subscribed)
    .map((f: ListResponse) => ({
      name: f.name,
      path: f.path,
      total: f.status?.messages ?? 0,
      unseen: f.status?.unseen ?? 0,
    }));
}

// ============================================================
// Body Structure Analysis
// ============================================================

interface BodyPartInfo {
  partNo: string;
  contentType: string;
  charset?: string;
  disposition?: string;
  filename?: string;
  size: number;
  encoding?: string;
}

/**
 * Walk the body structure tree and collect all leaf parts
 */
function walkBodyStructure(
  structure: MessageStructureObject,
  partPrefix: string = ''
): BodyPartInfo[] {
  const parts: BodyPartInfo[] = [];

  if (structure.type.startsWith('multipart/') && structure.childNodes) {
    structure.childNodes.forEach((child, index) => {
      const childPart = partPrefix ? `${partPrefix}.${index + 1}` : `${index + 1}`;
      parts.push(...walkBodyStructure(child, childPart));
    });
  } else {
    const filename =
      structure.dispositionParameters?.filename ||
      structure.parameters?.filename ||
      '';

    parts.push({
      partNo: partPrefix || '1',
      contentType: structure.type,
      charset: structure.parameters?.charset,
      disposition: structure.disposition,
      filename: filename || '',
      size: structure.size ?? 0,
      encoding: structure.encoding,
    });
  }

  return parts;
}

/**
 * Check if any part is an attachment
 */
function hasAttachmentInStructure(structure: MessageStructureObject): boolean {
  if (structure.childNodes) {
    return structure.childNodes.some((child) => hasAttachmentInStructure(child));
  }

  if (structure.disposition === 'attachment') return true;
  if (!structure.type.startsWith('text/') && !structure.type.startsWith('multipart/')) {
    const filename =
      structure.dispositionParameters?.filename ||
      structure.parameters?.filename;
    if (filename) return true;
  }
  return false;
}

/**
 * Find the best HTML and text body parts from the structure
 */
function findBodyParts(
  structure: MessageStructureObject,
  partPrefix: string = ''
): { htmlPart?: string; textPart?: string } {
  let htmlPart: string | undefined;
  let textPart: string | undefined;

  function walk(s: MessageStructureObject, prefix: string): void {
    if (s.type.startsWith('multipart/') && s.childNodes) {
      if (s.type === 'multipart/alternative') {
        for (let i = s.childNodes.length - 1; i >= 0; i--) {
          const child = s.childNodes[i];
          const childPrefix = prefix ? `${prefix}.${i + 1}` : `${i + 1}`;

          if (child.type === 'text/html' && !htmlPart) {
            htmlPart = childPrefix;
          } else if (child.type === 'text/plain' && !textPart) {
            textPart = childPrefix;
          } else if (child.type.startsWith('multipart/')) {
            walk(child, childPrefix);
          }
        }
      } else {
        s.childNodes.forEach((child, i) => {
          const childPrefix = prefix ? `${prefix}.${i + 1}` : `${i + 1}`;
          walk(child, childPrefix);
        });
      }
    } else {
      if (s.type === 'text/html' && !htmlPart) {
        htmlPart = prefix || '1';
      } else if (s.type === 'text/plain' && !textPart) {
        textPart = prefix || '1';
      }
    }
  }

  walk(structure, partPrefix);
  return { htmlPart, textPart };
}

/**
 * Extract attachment metadata from body structure
 */
function extractAttachments(structure: MessageStructureObject): EmailAttachment[] {
  const allParts = walkBodyStructure(structure);
  return allParts
    .filter((part) => {
      if (part.contentType === 'text/html' || part.contentType === 'text/plain') {
        if (part.disposition !== 'attachment') return false;
      }
      if (part.disposition === 'attachment') return true;
      if (
        !part.contentType.startsWith('text/') &&
        !part.contentType.startsWith('multipart/') &&
        part.filename
      ) {
        return true;
      }
      return false;
    })
    .map((part) => ({
      filename: decodeMimeHeader(part.filename || `attachment_${part.partNo}`),
      contentType: part.contentType,
      size: part.size,
      partId: part.partNo,
    }));
}

// ============================================================
// Email Operations
// ============================================================

/**
 * Extract EmailSummary from a FetchMessageObject
 */
function toEmailSummary(msg: FetchMessageObject): EmailSummary {
  const fromObj = msg.envelope?.from?.[0];
  const fromName = fromObj?.name ? decodeMimeHeader(fromObj.name) : '';
  const fromEmail = fromObj?.address || '';
  const subject = msg.envelope?.subject ? decodeMimeHeader(msg.envelope.subject) : '(No Subject)';
  let date = '';
  if (msg.envelope?.date) {
    const parsed = new Date(msg.envelope.date);
    if (!isNaN(parsed.getTime())) {
      date = parsed.toISOString();
    }
  }
  const flags = msg.flags ? Array.from(msg.flags) : [];
  const hasAttachments = msg.bodyStructure ? hasAttachmentInStructure(msg.bodyStructure) : false;

  return {
    uid: String(msg.uid),
    from: fromName || fromEmail,
    fromEmail,
    subject,
    date,
    flags,
    hasAttachments,
    snippet: '',
  };
}

/**
 * Fetch paginated email list with optional search/filter
 */
export async function fetchEmails(
  client: ImapFlow,
  folder: string,
  options?: { page?: number; limit?: number; search?: string; from?: string }
): Promise<{ emails: EmailSummary[]; total: number }> {
  const page = options?.page ?? 1;
  const limit = options?.limit ?? 20;
  const searchTerm = options?.search;
  const fromFilter = options?.from;

  const lock = await client.getMailboxLock(folder);
  try {
    // Build search query
    const searchQuery: Record<string, string | boolean> = {};

    if (fromFilter) {
      searchQuery.from = fromFilter;
    }
    if (searchTerm) {
      searchQuery.subject = searchTerm;
    }

    if (!searchTerm && !fromFilter) {
      searchQuery.all = true;
    }

    const matchingUids = await client.search(searchQuery, { uid: true });
    if (!matchingUids || matchingUids.length === 0) {
      return { emails: [], total: 0 };
    }

    const sortedUids = [...matchingUids].sort((a, b) => b - a);
    const total = sortedUids.length;

    const start = (page - 1) * limit;
    const pageUids = sortedUids.slice(start, start + limit);

    if (pageUids.length === 0) {
      return { emails: [], total };
    }

    // Fetch messages - request bodyStructure for attachment info and preview
    const fetchQuery = {
      uid: true,
      flags: true,
      envelope: true,
      bodyStructure: true,
      internalDate: true,
    };

    const messages: FetchMessageObject[] = [];
    for await (const msg of client.fetch(pageUids, fetchQuery, { uid: true })) {
      messages.push(msg);
    }

    messages.sort((a, b) => b.uid - a.uid);

    // For snippets, fetch the text body for the first few emails on the page
    const emails = messages.map(toEmailSummary);

    // Try to fetch snippets for emails (text preview, first 150 chars)
    if (emails.length > 0 && emails.length <= limit) {
      try {
        // Fetch a small preview for each email
        const snippetUids = emails.map(e => e.uid);
        // Use BODY.PEEK[1] for the first text part (usually the body preview)
        for await (const msg of client.fetch(snippetUids, {
          uid: true,
          bodyParts: ['1'],
        }, { uid: true })) {
          const idx = emails.findIndex(e => e.uid === String(msg.uid));
          if (idx !== -1 && msg.bodyParts) {
            const part = msg.bodyParts.get('1');
            if (part && Buffer.isBuffer(part)) {
              const text = decodeBuffer(part);
              // Strip HTML if present and take first 150 chars
              const cleanText = text
                .replace(/<[^>]*>/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
              emails[idx].snippet = cleanText.substring(0, 150);
            }
          }
        }
      } catch {
        // Snippet fetching is best-effort, don't fail the whole request
      }
    }

    return { emails, total };
  } finally {
    lock.release();
  }
}

/**
 * Fetch full email by UID
 */
export async function fetchEmailByUid(
  client: ImapFlow,
  folder: string,
  uid: string
): Promise<EmailDetail | null> {
  const lock = await client.getMailboxLock(folder);
  try {
    const msg = await client.fetchOne(
      uid,
      {
        uid: true,
        flags: true,
        envelope: true,
        bodyStructure: true,
        internalDate: true,
        size: true,
      },
      { uid: true }
    );

    if (!msg) return null;

    const summary = toEmailSummary(msg);

    // Extract "to" field from envelope
    const toRecipients = msg.envelope?.to || [];
    const to = toRecipients
      .map((r) => {
        const name = r.name ? decodeMimeHeader(r.name) : '';
        return name ? `${name} <${r.address}>` : r.address;
      })
      .filter(Boolean)
      .join(', ');

    // Extract "cc" field from envelope
    const ccRecipients = msg.envelope?.cc || [];
    const cc = ccRecipients
      .map((r) => {
        const name = r.name ? decodeMimeHeader(r.name) : '';
        return name ? `${name} <${r.address}>` : r.address;
      })
      .filter(Boolean)
      .join(', ');

    let html = '';
    let text = '';
    const attachments: EmailAttachment[] = [];

    if (msg.bodyStructure) {
      attachments.push(...extractAttachments(msg.bodyStructure));

      const { htmlPart, textPart } = findBodyParts(msg.bodyStructure);

      const partsToFetch: string[] = [];
      if (htmlPart) partsToFetch.push(htmlPart);
      if (textPart) partsToFetch.push(textPart);

      if (partsToFetch.length > 0) {
        const detailMsg = await client.fetchOne(
          uid,
          { bodyParts: partsToFetch },
          { uid: true }
        );

        if (detailMsg && typeof detailMsg === 'object' && 'bodyParts' in detailMsg && detailMsg.bodyParts) {
          if (htmlPart && detailMsg.bodyParts.has(htmlPart)) {
            const buf = detailMsg.bodyParts.get(htmlPart)!;
            const htmlPartInfo = walkBodyStructure(msg.bodyStructure).find(
              (p) => p.partNo === htmlPart
            );
            html = ensureNotQuotedPrintable(decodeBuffer(buf, htmlPartInfo?.charset, htmlPartInfo?.encoding));
          }

          if (textPart && detailMsg.bodyParts.has(textPart)) {
            const buf = detailMsg.bodyParts.get(textPart)!;
            const textPartInfo = walkBodyStructure(msg.bodyStructure).find(
              (p) => p.partNo === textPart
            );
            text = ensureNotQuotedPrintable(decodeBuffer(buf, textPartInfo?.charset, textPartInfo?.encoding));
          }
        }
      }
    }

    // Generate snippet from text content
    const snippetText = text || html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    const snippet = snippetText.substring(0, 150);

    return {
      ...summary,
      to,
      cc,
      html,
      text,
      snippet,
      attachments,
    };
  } finally {
    lock.release();
  }
}

/**
 * Download an attachment by part ID
 */
export async function downloadAttachment(
  client: ImapFlow,
  folder: string,
  uid: string,
  partId: string
): Promise<{ data: Buffer; filename: string; contentType: string } | null> {
  const lock = await client.getMailboxLock(folder);
  try {
    const msg = await client.fetchOne(
      uid,
      { uid: true, bodyStructure: true, bodyParts: [partId] },
      { uid: true }
    );

    if (!msg || !msg.bodyParts || !msg.bodyParts.has(partId)) return null;

    const data = msg.bodyParts.get(partId)!;
    if (!Buffer.isBuffer(data)) return null;

    // Get filename and content type from structure
    const allParts = walkBodyStructure(msg.bodyStructure);
    const partInfo = allParts.find(p => p.partNo === partId);

    return {
      data,
      filename: decodeMimeHeader(partInfo?.filename || `attachment_${partId}`),
      contentType: partInfo?.contentType || 'application/octet-stream',
    };
  } finally {
    lock.release();
  }
}

/**
 * Delete email by UID
 */
export async function deleteEmailByUid(
  client: ImapFlow,
  folder: string,
  uid: string
): Promise<boolean> {
  const lock = await client.getMailboxLock(folder);
  try {
    await client.messageDelete(uid, { uid: true });
    return true;
  } catch {
    return false;
  } finally {
    lock.release();
  }
}

/**
 * Add specific flags to an email
 */
export async function addFlags(
  client: ImapFlow,
  folder: string,
  uid: string,
  flags: string[]
): Promise<boolean> {
  const lock = await client.getMailboxLock(folder);
  try {
    await client.messageFlagsAdd(uid, flags, { uid: true });
    return true;
  } catch {
    return false;
  } finally {
    lock.release();
  }
}

/**
 * Remove specific flags from an email
 */
export async function removeFlags(
  client: ImapFlow,
  folder: string,
  uid: string,
  flags: string[]
): Promise<boolean> {
  const lock = await client.getMailboxLock(folder);
  try {
    await client.messageFlagsRemove(uid, flags, { uid: true });
    return true;
  } catch {
    return false;
  } finally {
    lock.release();
  }
}
