// API Response Types - matches backend IMAP types

export interface FolderInfo {
  name: string;
  path: string;
  total: number;
  unseen: number;
}

export interface EmailListItem {
  uid: string;
  from: string;
  fromEmail: string;
  subject: string;
  date: string;
  flags: string[];
  snippet: string;
  hasAttachments: boolean;
}

export interface AttachmentInfo {
  filename: string;
  contentType: string;
  size: number;
  partId: string;
}

export interface EmailDetail {
  uid: string;
  from: string;
  fromEmail: string;
  to: string;
  cc: string;
  subject: string;
  date: string;
  flags: string[];
  snippet: string;
  html: string;
  text: string;
  hasAttachments: boolean;
  attachments: AttachmentInfo[];
}

// API Response wrappers
export interface AuthStatusResponse {
  ok: boolean;
  email?: string;
  folder?: string;
  allowedFrom?: string;
  imapServer?: string;
}

export interface LoginResponse {
  ok: boolean;
  error?: string;
  server?: string;
  type?: string;
}

export interface FoldersResponse {
  ok: boolean;
  folders: FolderInfo[];
}

export interface EmailListResponse {
  ok: boolean;
  emails: EmailListItem[];
  total: number;
  page: number;
  limit: number;
}

export interface EmailDetailResponse {
  ok: boolean;
  email: EmailDetail;
}

export interface FlagsResponse {
  ok: boolean;
}

export interface DeleteResponse {
  ok: boolean;
}
