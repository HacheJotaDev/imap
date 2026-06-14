# Task 3-4-5: Backend Utilities & API Routes

## Summary
Built all backend utilities and API routes for the IMAP email viewer application.

## Files Created

### Library Files
- `/src/lib/imap.ts` - IMAP utility library with all functions (detectImapType, getImapServer, createImapClient, connectAndAuthenticate, listFolders, fetchEmails, fetchEmailByUid, deleteEmailByUid, setFlags, addFlags, removeFlags)
- `/src/lib/session.ts` - Session library using iron-session with getSession() and sessionOptions

### API Route Files
- `/src/app/api/auth/login/route.ts` - POST: IMAP auth + session save
- `/src/app/api/auth/logout/route.ts` - POST: Clear session
- `/src/app/api/auth/status/route.ts` - GET: Check auth status
- `/src/app/api/folders/route.ts` - GET: List mailboxes
- `/src/app/api/emails/route.ts` - GET: Paginated email list with search
- `/src/app/api/emails/[uid]/route.ts` - GET/DELETE/PATCH: Single email operations
- `/src/app/api/emails/flags/route.ts` - POST: Flag actions (read/unread/flag/unflag)

## Key Implementation Details

### IMAP Library
- Uses `imapflow` package for all IMAP operations
- MIME header decoding supports Base64 and Quoted-Printable encoded words with charset fallbacks
- Body structure analysis walks the MIME tree to find HTML/text parts and attachment metadata
- Two-step email detail fetching: first get structure, then fetch specific body parts
- All operations use `getMailboxLock` for thread-safe mailbox access
- UIDs sorted descending for newest-first ordering

### Session
- Encrypted cookie-based sessions using `iron-session`
- 8-hour session lifetime
- Stores: email, password, folder, allowedFrom, imapServer, isLoggedIn

### API Routes
- All routes check session authentication first, return 401 if not logged in
- All IMAP clients properly closed in `finally` blocks
- Proper error handling with descriptive messages
- No `any` types used

## Verification
- TypeScript compilation: No errors in src/ files
- ESLint: Passes with no errors
- Dev server: Running successfully
