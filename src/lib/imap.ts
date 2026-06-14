import { ImapFlow, type FetchMessageObject, type ListResponse, type MessageStructureObject } from 'imapflow';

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
}

export interface EmailDetail extends EmailSummary {
  to: string;
  html: string;
  text: string;
  attachments: EmailAttachment[];
}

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
 * Decode a buffer with fallback encodings
 */
function decodeBuffer(buf: Buffer, suggestedCharset?: string): string {
  const encodings = [suggestedCharset, 'utf-8', 'latin-1', 'cp1252'].filter(
    (e): e is string => typeof e === 'string' && e.length > 0
  );

  for (const enc of encodings) {
    try {
      const decoded = buf.toString(enc as BufferEncoding);
      // Check for replacement characters which indicate decoding failure
      if (!decoded.includes('\ufffd') || enc === 'cp1252') {
        return decoded;
      }
    } catch {
      continue;
    }
  }
  return buf.toString('binary');
}

/**
 * Decode MIME encoded words in a header value
 */
function decodeMimeHeader(header: string): string {
  if (!header) return '';

  // Handle unknown-8bit content-transfer-encoding fallback
  let result = header;

  // Replace MIME encoded words
  result = result.replace(/=\?[^?]+\?[BbQq]\?[^?]*\?=/g, (match) => decodeMimeWord(match));

  return result.trim();
}

// ============================================================
// IMAP Server Detection
// ============================================================

const GMAIL_DOMAINS = new Set(['gmail.com', 'googlemail.com']);
const OUTLOOK_DOMAINS = new Set(['hotmail.com', 'outlook.com', 'live.com', 'msn.com']);

/**
 * Auto-detect IMAP server type from email domain
 */
export function detectImapType(email: string): 'gmail' | 'outlook' | 'hosting' | 'unknown' {
  const domain = email.split('@')[1]?.toLowerCase();
  if (!domain) return 'unknown';

  if (GMAIL_DOMAINS.has(domain)) return 'gmail';
  if (OUTLOOK_DOMAINS.has(domain)) return 'outlook';

  // Try DNS lookup for imap.domain
  try {
    // Synchronous check using dns.resolve - we'll handle this asynchronously in the caller
    // For synchronous detection, we check common patterns
    const commonHostingDomains = [
      'yahoo.com', 'yahoo.co.uk', 'yahoo.de', 'yahoo.fr', 'yahoo.it', 'yahoo.es',
      'aol.com', 'icloud.com', 'me.com', 'mac.com',
      'protonmail.com', 'proton.me', 'pm.me',
      'zoho.com', 'yandex.com', 'yandex.ru',
      'gmx.com', 'gmx.net', 'gmx.de', 'gmx.co.uk',
      'web.de', 'mail.com', 't-online.de',
    ];

    if (commonHostingDomains.includes(domain)) return 'hosting';

    // Default to unknown - the caller should try DNS resolution
    return 'unknown';
  } catch {
    return 'unknown';
  }
}

/**
 * Async version that actually does DNS resolution
 */
export async function detectImapTypeAsync(email: string): Promise<'gmail' | 'outlook' | 'hosting' | 'unknown'> {
  const domain = email.split('@')[1]?.toLowerCase();
  if (!domain) return 'unknown';

  if (GMAIL_DOMAINS.has(domain)) return 'gmail';
  if (OUTLOOK_DOMAINS.has(domain)) return 'outlook';

  // Try DNS lookup
  try {
    const { resolve4 } = await import('dns/promises');
    await resolve4(`imap.${domain}`);
    return 'hosting';
  } catch {
    return 'unknown';
  }
}

/**
 * Get IMAP server address based on type and domain
 */
export function getImapServer(type: string, domain: string): string {
  switch (type) {
    case 'gmail':
      return 'imap.gmail.com';
    case 'outlook':
      return 'outlook.office365.com';
    case 'hosting':
      return `imap.${domain}`;
    default:
      return `mail.${domain}`;
  }
}

// ============================================================
// IMAP Client Creation & Connection
// ============================================================

/**
 * Create an IMAP client instance (does not connect)
 */
export function createImapClient(email: string, password: string, customServer?: string): ImapFlow {
  const domain = email.split('@')[1]?.toLowerCase() || '';
  const type = detectImapType(email);
  const server = customServer || getImapServer(type, domain);

  return new ImapFlow({
    host: server,
    port: 993,
    secure: true,
    auth: {
      user: email,
      pass: password,
    },
    logger: false,
  });
}

/**
 * Create, connect, and authenticate an IMAP client
 */
export async function connectAndAuthenticate(
  email: string,
  password: string,
  customServer?: string
): Promise<ImapFlow> {
  const client = createImapClient(email, password, customServer);
  await client.connect();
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

  // If multipart, recurse into children
  if (structure.type.startsWith('multipart/') && structure.childNodes) {
    structure.childNodes.forEach((child, index) => {
      const childPart = partPrefix ? `${partPrefix}.${index + 1}` : `${index + 1}`;
      parts.push(...walkBodyStructure(child, childPart));
    });
  } else {
    // Leaf node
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

  // It's an attachment if it has attachment disposition or is a non-text part
  if (structure.disposition === 'attachment') return true;
  if (!structure.type.startsWith('text/') && !structure.type.startsWith('multipart/')) {
    // Non-text, non-multipart part with a filename is likely an attachment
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
      // For multipart/alternative, prefer HTML over text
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
        // For other multipart types, walk all children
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
      // Skip text/html and text/plain body parts
      if (part.contentType === 'text/html' || part.contentType === 'text/plain') {
        if (part.disposition !== 'attachment') return false;
      }
      // Include parts with attachment disposition
      if (part.disposition === 'attachment') return true;
      // Include non-text parts with filenames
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
      filename: part.filename || `attachment_${part.partNo}`,
      contentType: part.contentType,
      size: part.size,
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
  const date = msg.envelope?.date ? new Date(msg.envelope.date).toISOString() : '';
  const flags = msg.flags ? Array.from(msg.flags) : [];
  const hasAttachments = msg.bodyStructure ? hasAttachmentInStructure(msg.bodyStructure) : false;

  // Build a snippet from the envelope in-reply-to or a preview placeholder
  const snippet = '';

  return {
    uid: String(msg.uid),
    from: fromName || fromEmail,
    fromEmail,
    subject,
    date,
    flags,
    hasAttachments,
    snippet,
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

  // Lock the mailbox
  const lock = await client.getMailboxLock(folder);
  try {
    // Build search query
    const searchQuery: Record<string, string | boolean> = {};

    if (searchTerm && fromFilter) {
      // Use OR for combined search
      // imapflow search doesn't have direct OR in the object, so search by both
      searchQuery.from = fromFilter;
      searchQuery.subject = searchTerm;
    } else if (searchTerm) {
      searchQuery.subject = searchTerm;
    } else if (fromFilter) {
      searchQuery.from = fromFilter;
    }

    // If no search criteria, search all
    if (!searchTerm && !fromFilter) {
      searchQuery.all = true;
    }

    // Search for matching UIDs
    const matchingUids = await client.search(searchQuery, { uid: true });
    if (!matchingUids || matchingUids.length === 0) {
      return { emails: [], total: 0 };
    }

    // Sort UIDs descending (newest first)
    const sortedUids = [...matchingUids].sort((a, b) => b - a);
    const total = sortedUids.length;

    // Paginate
    const start = (page - 1) * limit;
    const pageUids = sortedUids.slice(start, start + limit);

    if (pageUids.length === 0) {
      return { emails: [], total };
    }

    // Fetch messages for this page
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

    // Sort messages by UID descending (should already be, but ensure)
    messages.sort((a, b) => b.uid - a.uid);

    const emails = messages.map(toEmailSummary);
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
    // First fetch: get structure and metadata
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

    // Extract basic info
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

    // Analyze body structure
    let html = '';
    let text = '';
    const attachments: EmailAttachment[] = [];

    if (msg.bodyStructure) {
      attachments.push(...extractAttachments(msg.bodyStructure));

      // Find HTML and text body parts
      const { htmlPart, textPart } = findBodyParts(msg.bodyStructure);

      // Fetch body parts
      const partsToFetch: Array<string | { key: string; start?: number; maxLength?: number }> = [];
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
            // Find charset from structure
            const htmlPartInfo = walkBodyStructure(msg.bodyStructure).find(
              (p) => p.partNo === htmlPart
            );
            html = decodeBuffer(buf, htmlPartInfo?.charset);
          }

          if (textPart && detailMsg.bodyParts.has(textPart)) {
            const buf = detailMsg.bodyParts.get(textPart)!;
            const textPartInfo = walkBodyStructure(msg.bodyStructure).find(
              (p) => p.partNo === textPart
            );
            text = decodeBuffer(buf, textPartInfo?.charset);
          }
        }
      }
    }

    // Generate snippet from text content (strip HTML tags if needed)
    const snippetText = text || html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    const snippet = snippetText.substring(0, 150);

    return {
      ...summary,
      to,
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
 * Delete email by UID (mark as \Deleted and expunge)
 */
export async function deleteEmailByUid(
  client: ImapFlow,
  folder: string,
  uid: string
): Promise<boolean> {
  const lock = await client.getMailboxLock(folder);
  try {
    // Mark as \Deleted and expunge
    await client.messageDelete(uid, { uid: true });
    return true;
  } catch {
    return false;
  } finally {
    lock.release();
  }
}

/**
 * Set flags on an email
 */
export async function setFlags(
  client: ImapFlow,
  folder: string,
  uid: string,
  flags: string[]
): Promise<boolean> {
  const lock = await client.getMailboxLock(folder);
  try {
    await client.messageFlagsSet(uid, flags, { uid: true });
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
