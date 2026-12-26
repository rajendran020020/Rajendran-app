# RAJENDRAN personal cloud app

React + TypeScript + Vite + Supabase + Capacitor. All personal records and files are stored in Supabase. No sample user data. The browser stores only the auth session and theme/language preferences. The project uses hash-free single-page navigation (no deep-link routes), relative asset paths for GitHub Pages and Capacitor.

## Database migration
The existing `profiles` and `records` schemas were not provided, so this additive migration does not modify them or automatically import their data. It creates `raj_profiles`, `raj_entries`, and `raj_files` with owner RLS. Existing data stays intact. To migrate old data later, inspect its schema first and map fields explicitly. The private `rajendran-files` bucket is reused. Storage objects must use the signed-in user's UUID as their first path segment; older objects outside that layout are not automatically visible. Review existing storage policies before deployment; the restrictive bucket guard protects this bucket even if older permissive policies exist. Do not run this in a project without reviewing existing policies. Back up first.

## 1. Supabase (mobile browser)
1. Open https://supabase.com/dashboard and select your existing project.
2. Open SQL Editor > New query. Open `sql/setup.sql` from this project, copy all, paste and press Run. Check for success. Run once; it is designed to be repeatable.
3. Open Authentication > Providers > Email. Enable email/password and email confirmation. Configure an SMTP provider for reliable email delivery; built-in mail has rate limits.
4. Authentication > URL Configuration: set Site URL to `https://YOUR-GITHUB-USERNAME.github.io/rajendran-app/`. Add that exact URL to Redirect URLs. Replace the username. For local development also allow `http://localhost:5173/`. The app uses the current page URL for email links.
5. Project Settings > API Keys: copy the publishable key (or legacy anon key). Never use a secret/service_role key or database password. The project URL is `https://tquomzrliestesocpbcx.supabase.co`.

## 2. GitHub
1. Open https://github.com on your phone. Create a repository named `rajendran-app`, or use the existing one after backing it up. Upload the contents of this ZIP, not the enclosing folder. Ensure `.github/workflows` and `.env.example` are included. Mobile browser desktop site mode may help. GitHub's upload UI may not accept folders on some phones; use a computer or GitHub Codespaces to extract and commit the ZIP contents. Do not commit real keys in source files.
2. Repository > Settings > Secrets and variables > Actions > New repository secret. Name: `SUPABASE_PUBLISHABLE_KEY`; value: your publishable key. This is embedded in the built client, so it is not a server secret. RLS is essential.
3. Settings > Pages > Build and deployment > Source > GitHub Actions. If required, enable Actions under Settings > Actions > General. Workflows run on pushes to `main`; if your default branch differs, change both workflow branch filters.
4. Actions > Publish website > Run workflow (or push a commit). Open the deployment URL shown by the workflow. The site uses relative assets so `/rajendran-app/` works.
5. Actions > Build Android APK > Run workflow. Wait for green check. Open the completed run > Artifacts > RAJENDRAN-debug. Download the ZIP, extract `app-debug.apk`, open it and allow installation from your browser or file manager when Android asks. Debug APK is for testing, not Play Store release. Workflow generates the Android project using Capacitor on each build; no native folder needs to be committed. Builds require network access and GitHub Actions quota.

## 3. Use and test
Open the website, register, confirm the email, then log in. Add a note, edit it, favourite it, search, and upload a photo in My Photos. In My Profile choose the uploaded photo and save. Log in with the same account on a second device and check the data. Use a second account to verify isolation. Test logout, password reset, and file download. Preview supports images, video and PDF; other formats open/download via the device. File upload progress is shown in stages (not byte-accurate). Files can be tagged, renamed, searched and deleted. Story and project/goal attachments select an already uploaded file. Deleting a file does not delete entries referencing it. Profile photo is selected from uploaded photos. Settings change language and theme on that device.

Temporary sign-in defaults can be supplied through the `VITE_DEFAULT_EMAIL` and `VITE_DEFAULT_PASSWORD` repository variables. The build automatically attempts that login once per tab session and also pre-fills the fields. Remove both values before a permanent release; password defaults are embedded in the browser build, not suitable as secure credentials.

## Android email links
Email verification and password reset links open the website URL configured above, not a native deep link. Reset the password in the browser, then log in on Android. This avoids requiring Android app-link verification. If email confirmation is enabled, registration does not immediately create a session. Use the email link first.

## Local development
Install Node.js 22. Copy `.env.example` to `.env.local` and set the publishable key. Run `npm install`, then `npm run dev`. Never commit `.env.local`. `npm run build` type-checks and builds. For local Android builds install Android Studio/SDK and Java 21; run `npm run build`, `npx cap add android`, `npx cap sync android`, then `npx cap open android`. The generated android folder is ignored; commit native changes only if you intentionally change the workflow to use them.

## Security and limitations
All application data is protected by authenticated owner RLS. Storage uses short-lived signed URLs (5 minutes); anyone holding a signed URL can access that file until it expires. Do not share these URLs. Noindex metadata is not access control. Supabase Auth email configuration, rate limits, storage limits and project availability apply. This source has not been tested against your live Supabase project. Inspect SQL and test with two accounts before storing sensitive data. The app uses client-side access with the publishable key; never add a service role key to the app. Data deletion is permanent; back up important files separately.
