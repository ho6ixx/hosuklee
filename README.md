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

## Visual-first portfolio update
- Public project details display `PROJECTS.keywords` instead of full contributions. Original text remains in the Sheet and admin editor. `MEDIA.type` is optional: auto / embed / image / video / link. Public URLs or supported platform embeds work without a separate storage account.
- About is a distinct static route `/about/`. It reads name, role, location, intro, current role and contact from the existing profile. The home page no longer repeats the full profile.
- Direct media uploads require a **public Vercel Blob store** on the same project. In Storage > Create > Blob, choose Public, connect the store with a read-write token environment variable named BLOB_READ_WRITE_TOKEN (Preview first), then redeploy. No paid plan needs to be activated for testing within Hobby limits. Upload only your own or authorized public images/videos. Files are publicly accessible by their URL even if a project is saved as a draft. File limit 50 MB per upload, supported image/video formats only. Upload adds a URL to the project editor; Save writes that URL to MEDIA. Removing a media row does not delete the Blob; manage unused files in the Vercel Storage browser. Do not connect Blob for public operation with a short PIN until independent authentication and rate limits are configured.
- Vercel runs `npm run build` (configured in vercel.json) to copy the static site and bundle the upload client using esbuild. API routes remain server functions. If project-level build overrides conflict, use the repository settings or set Build Command to npm run build and Output Directory to dist.

- About visibility: in Admin > 프로필 / 경력 편집, independently toggle Experience and Education and save. Flags are saved as PROFILE keys show_experience and show_education (missing = OFF). Currently stays visible; hidden sections are excluded from the public CMS payload and built static profile JSON.
- Main, project detail and About share a fixed footer clock using Asia/Seoul (KST).

- Admin > 프로필 / 경력 편집 > 메인 섹션 / Contact 설정: edit homepage section headings and optional links, plus the header Contact label and URL. The header navigation anchors and project categories remain unchanged. Empty Contact URL falls back to the profile email; blank section link disables linking.

- Admin > 프로필 / 경력 편집 > 메인 섹션 / Contact 설정: 프로젝트 기간 공개 (전체) defaults OFF. It controls all public project dates and the Projects year range while preserving the underlying period fields in the CMS.

- Admin sidebar: drag the ↕ handle within a category (or focus the handle and use Up/Down) to reorder the project's public position. The authenticated reorder endpoint validates the group versions and saves only the sort_order cells.

- Existing project URL slugs can be renamed in the admin. Save checks for duplicate project/media slugs, replaces the original project row, and saves its media links under the new slug without changing Blob URLs. The old project address is not redirected.

- External link rows support an optional cover image URL or Vercel Blob image upload. The CMS stores it in MEDIA.cover_url (column E; created on the next project save). Covered links appear in the visual grid and the image opens the original external URL. Upload authorized images only.

## Editorial layout and media settings
- Homepage defaults to title-only with three sections. Admin > 사이트 / 디자인 / 프로필 설정 controls the hero, title, section order/visibility, navigation, footer/clock, SEO, favicon and bounded layout values. All are saved in existing PROFILE key/value rows; no additional worksheet needed. Existing custom section labels are retained (the former exact default ADDITIONAL PROJECTS becomes INDEPENDENT). Internal category IDs remain work/additional/music.
- PROJECTS column K `cover_url` is an optional HTTPS hover cover; if blank, the first eligible media cover or uploaded image is used. MEDIA columns F:H are `display_mode`, `width`, `ratio`. Old rows without these columns remain readable; headers are added on the next project save. Options: auto/embed/inline/overlay/link, auto/full/half/third, original/16:9/4:5/1:1/9:16. Default social/video-platform embed opens in an overlay; if no cover is set, a text cover is used. No image is fetched automatically from outside sites. Direct images and videos work as before.
- Overlay loads the iframe on click, with native dialog close/ESC, original URL available, and removes the iframe on close. Provider content still follows the platform's own embedding permissions and UI.
- Media Library lists attached project media and links to their editor; unreferenced Blob files can be managed in Vercel Storage.
- Direct spreadsheet editing remains available: keep headers and IDs intact, and do not edit during an admin save. Make a sheet backup before bulk changes. Existing columns and rows are retained; use project save to initialize added headers.

## Automatic cover images and full-bleed archive
- MEDIA I/J are optional `cover_mode` (auto/manual/none) and `auto_cover_url`. Legacy nonempty cover_url defaults to manual; other rows default to auto. Existing headers remain accepted; next project save appends the new headers. YouTube uses validated video-ID thumbnail CDN URLs with a lower-resolution fallback. No API key or separate service is necessary for YouTube.
- The editor discovers Vimeo/open-graph images from public HTTPS metadata where available; lookup is authenticated, bounded and refuses private-network destinations. Open a project in the admin, verify the cover and save to persist newly discovered metadata. Instagram/TikTok auto images aren't supported. Directly uploaded video files generate a local still when browser decoding permits; existing Blob videos can use "자동 썸네일 가져오기".
- Set manual to replace a thumbnail with an uploaded image or URL, none to suppress it. Removing a cover does not delete the underlying Blob object. In auto mode missing images fall back to text covers. Header and archive rules extend to viewport edges; text retains the configured gutters.

## Streamlined admin and index alignment
- Main / Design > Project list provides alignment (left/center/right/alternate). Left is the default. Titles use the full content width; optional client/date sit on the following line. Desktop fits long titles down to 28px before permitting wrapping; short titles stay at the configured size. Mobile uses natural wrapping. Existing saved settings are retained.
- Admin has focused Projects, Main/Design, About/Career, Site Settings, and Media Library destinations. Project search disables drag ordering while filtered; advanced project and media controls remain accessible but collapsed by default. New project URL slug derives from the title and can be edited in advanced settings. Save and preview stay in a sticky toolbar. Unsaved edits prompt on switching away, while switching between settings panels retains edits until Save.
- The existing PROFILE sheet stores project_alignment as a key/value row on the next settings save. No schema migration or new environment variables needed.

## Classic archive and visitor colors
- The public homepage opens directly on the archive; the old hero is removed from the public page. Client/title/arrow rows restore inset dividers and bold titles. Main / Design controls archive_font and show_archive_client (new defaults 32px and ON, respectively); the earlier layout's settings keys are retained for compatibility. Project/media data and saved alignment are unchanged.
- The site's final wordmark period is rendered in an inverted block. The fixed footer centers COLOR on desktop and mobile. Background and text each have one continuous multicolor slider (white, pastels, vivid colors, dark shades and black); SWAP and RESET are available. Changes are saved to the visitor's own browser only with no contrast restriction, even identical colors. The COLOR panel stays white / #222222 so RESET can always restore the defaults; third-party embeds and media retain their original colors. The COLOR control can be hidden in Admin > 사이트 설정.

- Homepage hover thumbnails have been removed entirely, including the old admin display switch. Existing project cover and media URLs remain intact; detail-page media covers still work.

- Admin > 사이트 설정 > 기본 설정 > 헤더 메뉴 글자 굵기 controls the public navigation (Regular 400 / Medium 500 / Semibold 600 / Bold 700). Defaults to Medium, saves as PROFILE.nav_weight, and leaves the wordmark, Contact and project titles unchanged.

- COLOR uses the selected page foreground/background, except identical-color combinations use a readable recovery button. SHUFFLE picks a different curated pairing from the spectrum, sometimes inverted, while manual sliders remain unrestricted. Clicking the independent wordmark period shuffles as well; clicking the name still navigates home. Both respect the CMS color-control visibility setting.

- Optional project-level image/video credits: fill Credits — 이미지 / 영상 출처 in the project editor, independent of the existing live-performance credit. Displayed as small multiline text after the media grid, omitted if blank. The new PROJECTS column L (media_credits) is optional on legacy sheets and initialized on the next project save; per-image attribution may be included in the media display name. Enter only verified credit/attribution information.

- Spotify: paste an authorized open.spotify.com track/album/playlist URL (including intl-XX and embed URL forms). Auto mode shows Spotify’s official player directly; inline, overlay, link and manual/auto covers remain available. Album/playlist height 352px; track height 152px. Containers narrower than 280px fall back to the external link. The authenticated thumbnail endpoint requests only official oEmbed metadata, not audio; if the provider does not return cover art, use a manual cover. Short redirect URLs should be replaced with full Spotify URLs. Only share content you have permission to publish.

- About displays email inside a Contact section after Currently/Experience/Education. Its heading is editable under About / 경력 > 섹션 제목; the email uses the basic profile email. The header contact label/link are separate settings in 사이트 설정 > Contact. A full HTTPS link ending in /about/#contact targets the new section.

- About / 경력 > 디자인 설정 > 이메일 폰트 크기 changes the Contact email only (12–32 px, default 16px).

- Project media layout editor: open **레이아웃 편집**, drag media to reorder or change starting column, resize in 12-column increments, or use the keyboard-accessible controls. Apply stages edits; Save persists them. Auto groups consecutive images according to their aspect ratios; non-image media defaults to full width when initialized. Mobile stacks all items in order. Existing media remain on the legacy layout until the editor is applied. MEDIA K:O store optional layout_mode, grid_start, grid_span, grid_break and grid_ratio; the next project save creates the headers. Do not use an older deployed admin to modify the sheet after saving grid layouts. Preview uses covers or placeholders for embeds, not live players.

- Optional public Project Note (PROJECTS column M, project_note) supports up to 3000 characters with line breaks. Empty notes are hidden. The header is added on the next project save; older rows remain readable. The field is separate from private contributions and Artist Lineup.
