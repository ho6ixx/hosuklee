# HOSUK LEE — portfolio
Editorial portfolio plus private Google Sheets CMS, served by Vercel. Public photos/videos are embedded from supported external platforms; direct links remain available. Do not upload or copy copyrighted media.

## Editing
- Design: `style.css`; page structure: `index.html`; display logic: `main.js` and `shared.js`.
- Admin UI: `admin/index.html` and `admin/admin.js`. Direct URL only: `/admin/`.
- Server-side data and authentication: `api/cms.js`. Never add credentials to GitHub.
- Edit content in the private CMS spreadsheet, or via the admin after setup. Keep all five tab names and header rows unchanged. PROJECTS.slug identifies a project and MEDIA.slug connects its links. Use TRUE/FALSE for published, sort_order for sequence, one contribution per line inside a cell, and work/additional/music for category. Direct edits should be made by a single editor; don't edit the sheet while saving from admin.
- Before setup the public preview uses the seeded JSON files; the admin stays locked. After connection, Sheet data supersedes the JSON files.

## Connect Google Sheets
1. Create a Google Cloud project, enable Google Sheets API, create a service account in IAM, and generate a JSON key. No Cloud project-wide role or domain-wide delegation is needed for this spreadsheet.
2. Share the CMS spreadsheet with the service account's client_email as **Editor**. Keep general access Restricted.
3. In Vercel > project > Settings > Environment Variables add:
   - GOOGLE_SHEET_ID = the ID in the private Sheet URL
   - GOOGLE_SERVICE_ACCOUNT_EMAIL = JSON client_email
   - GOOGLE_PRIVATE_KEY = JSON private_key (multi-line or escaped newlines)
   - ADMIN_PASSWORD = a password of at least 4 characters (16+ strongly recommended; a 4-digit PIN is for protected preview testing only; do not expose a short PIN publicly without independent authentication and durable rate limiting)
   - ADMIN_SESSION_SECRET = random secret, at least 32 characters (generate e.g. openssl rand -hex 32)
   Set private key, password and session secret as sensitive. Never paste them into source code or chat. Scope to preview first. Redeploy after changing environment variables.
4. Test public and admin read/write in preview, including hiding a draft, saving a new project, editing a project, deleting a test project, and saving profile. Test invalid passwords and direct unauthorized API requests. Configure a Vercel Firewall rate limit for POST /api/cms before production; the function's in-memory login limiter is best-effort only, not shared across instances. Then set production variables and merge only after verifying preview.
5. Existing production branch and domain remain untouched until merge.

The CMS is a small single-editor content store, with up to 999 populated data rows per tab. Version checks detect stale project/profile snapshots; they are not transactional locks against simultaneous external sheet editing.
