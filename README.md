# RAJENDRAN — personal cloud space

A responsive React + TypeScript personal dashboard. Supabase Auth keeps the same account on your devices; PostgreSQL stores your records and the private `rajendran-files` bucket stores uploads. The Android wrapper is Capacitor. English and Tamil labels, light/dark themes, email verification, reset password, profile, notes, contacts, skills, timeline entries, files, projects and goals are included.

> **Protect your information:** Never put a Supabase `service_role` key, database password, or GitHub secret in this app. The browser/Android app uses only the Supabase publishable (or legacy anon) key. RLS is the security boundary; the key itself is public.

## Project files

```text
.
├── .env.example
├── .github/workflows/
│   ├── android-apk.yml
│   └── deploy-pages.yml
├── capacitor.config.ts
├── index.html
├── package.json
├── src/
│   ├── App.tsx
│   ├── auth/useAuth.ts
│   ├── lib/data.ts
│   ├── lib/records.ts
│   ├── lib/supabase.ts
│   ├── lib/types.ts
│   ├── main.tsx
│   └── styles.css
├── supabase/migrations/
│   └── 20261225000100_rajendran_personal_app.sql
├── tsconfig*.json
└── vite.config.ts
```

## தமிழில் — முதல் முறையாக அமைப்பது

### 1. Supabase-ஐ இணைக்கவும்

1. மொபைல் உலாவியில் [supabase.com/dashboard](https://supabase.com/dashboard) திறந்து, `tquomzrliestesocpbcx` project-ஐத் தேர்வு செய்யவும்.
2. இடது பக்கத்தில் **SQL Editor** → **New query** அழுத்தவும்.
3. GitHub-இல் `rajendran020020/Rajendran-app` repository திறக்கவும். `supabase/migrations/20261225000100_rajendran_personal_app.sql` கோப்பைத் திறந்து **Raw** அழுத்தி, முழு SQL-ஐ நகலெடுக்கவும்.
4. Supabase SQL Editor-இல் ஒட்டிவிட்டு **Run** அழுத்தவும். இந்த migration `profiles`/`records` அட்டவணைகளில் இல்லாத app columns-ஐ மட்டும் சேர்க்கிறது; ஏற்கனவே உள்ள columns-ஐ அழிக்காது. அது இந்த app-க்கான RLS policies-ஐ owner-only ஆக அமைத்து, `rajendran-files` bucket-ஐ private ஆக வைக்கிறது. பழைய `profiles`/`records` policies மாற்றப்படும். தனி bucket-களுக்கான வேறு policies பாதுகாக்கப்படும்.
5. SQL வெற்றிகரமாக முடிந்ததை உறுதி செய்யவும். இந்த migration `rajendran-files` private storage bucket-ஐ உருவாக்கும் அல்லது ஏற்கனவே இருந்தால் private-ஆக அமைக்கும். ஏற்கனவே உள்ள அட்டவணையில் `user_id` வேறு data type-ஆக இருந்தால், மாற்றத்தை ஓட்டாமல் நிறுத்தி schema-ஐ சரிபார்க்கவும்; இந்த app `uuid`-ஐ எதிர்பார்க்கிறது.
6. Supabase project-இல் **Project Settings → API** திறந்து Project URL மற்றும் **Publishable key**-ஐப் பார்க்கவும் (பழைய dashboard-இல் `anon` / public key என்று இருக்கலாம்). `service_role` key-ஐ எப்போதும் பயன்படுத்த வேண்டாம்.
7. **Authentication → URL Configuration**-இல் Site URL-ஐ `https://rajendran020020.github.io/rajendran-app/` என அமைக்கவும். Redirect URLs-இல் `https://rajendran020020.github.io/rajendran-app/**` மற்றும் உள்ளூர் சோதனைக்கு `http://localhost:5173/**` சேர்க்கவும்.
8. **Authentication → Providers → Email**-இல் Email provider இயக்கப்பட்டிருப்பதை உறுதி செய்யவும். Confirmation email இயக்கப்பட்டால், பதிவு செய்த பிறகு வந்த மின்னஞ்சலில் உள்ள இணைப்பை அழுத்த வேண்டும்.

### 2. GitHub Actions-க்கு app key சேர்க்கவும்

1. GitHub-இல் repository திறந்து **Settings → Secrets and variables → Actions → Variables → New repository variable** அழுத்தவும்.
2. `VITE_SUPABASE_URL` என்ற பெயரில் `https://tquomzrliestesocpbcx.supabase.co` சேர்க்கவும்.
3. மீண்டும் **New repository variable** அழுத்தி `VITE_SUPABASE_ANON_KEY` என்ற பெயரில் Supabase-இன் **publishable/anon** key சேர்க்கவும். இது frontend-இல் பயன்படும் public key; `service_role` key அல்ல.
4. `Settings → Pages → Build and deployment → Source`-இல் **GitHub Actions** தேர்வு செய்யவும்.
5. இந்த account-இல் ஏற்கனவே `Rajendran-app` (capital `R`) என்ற private repository இருந்ததால் அதையே பயன்படுத்துகிறோம். GitHub-இல் பெயர் பெரும்பாலும் case-insensitive; ஆனால் Pages காட்டும் URL வேறுபட்டால் repository-யின் **Settings → General → Repository name**-இல் `rajendran-app` என மாற்றி, அதே lowercase URL-ஐ Supabase Auth redirect allowlist-இலும் அமைக்கவும். இந்த app-இன் Vite base path `/rajendran-app/` ஆகவே அமைக்கப்பட்டுள்ளது.
6. Repository-இல் மாற்றம் push செய்ததும் Actions workflow தானாக website-ஐ deploy செய்து Android debug APK-ஐ உருவாக்கும். முதல் run-க்கு சில நிமிடங்கள் ஆகலாம். Pages வசதி உங்கள் private repository-க்கு கிடைக்காவிட்டால் GitHub plan-ஐ மேம்படுத்தவும் அல்லது repository-ஐ public-ஆக மாற்றவும்; அப்போதுதான் இலவச Pages பயன்படுத்தலாம்.

### 3. மொபைலில் கோப்புகளை மாற்றுவது

GitHub app அல்லது `github.com`-இல் repository திறக்கவும். கோப்பைத் திறந்து pencil **Edit** அழுத்தி, முழு file-ஐத் தேர்ந்தெடுத்து code-ஐ ஒட்டவும்; **Commit changes** அழுத்தவும். புதிய கோப்புக்கு repository → **Add file → Create new file** சென்று, கீழே கொடுக்கப்பட்டுள்ள முழு path-ஐ `File name`-இல் தட்டச்சு செய்து code-ஐ ஒட்டவும். இத்திட்டத்தின் source files ஏற்கனவே repository-இல் சேர்க்கப்பட்டுள்ளன; சாதாரணமாக புதியதாக உருவாக்க வேண்டியதில்லை.

### 4. Website-ஐ வெளியிடுதல்

Private repository-க்கு Pages உங்கள் திட்டத்தில் கிடைக்கிறதா என்பதை **Settings → Pages**-இல் சரிபார்க்கவும். கிடைத்தால் source-ஐ `main` branch-க்கு commit செய்யவும்; `Deploy website to GitHub Pages` தானாக இயக்கப்படும். `Actions` tab-இல் workflow-க்கு பச்சை check வந்ததும் **Settings → Pages**-இல் காட்டப்படும் URL-ஐத் திறக்கவும். URL பொதுவாக `https://rajendran020020.github.io/rajendran-app/`.

### 5. APK உருவாக்கி நிறுவுதல்

1. GitHub repository-யின் **Actions** tab-ஐத் திறக்கவும்.
2. **Build Android debug APK** workflow-ஐத் தேர்வு செய்து **Run workflow → Run workflow** அழுத்தவும். அல்லது `main`-க்கு commit செய்யவும்.
3. முடிந்த workflow-ஐத் திறந்து, கீழே உள்ள **Artifacts** பகுதியில் `rajendran-debug-apk` அழுத்தி ZIP-ஐப் பதிவிறக்கவும்.
4. Android-இல் ZIP-ஐ extract செய்து `app-debug.apk`-ஐத் திறக்கவும். Android கேட்டால் அந்த browser/file manager-க்கு **Install unknown apps / Allow from this source** அனுமதியை தற்காலிகமாக வழங்கி நிறுவவும். முடிந்ததும் அந்த அனுமதியை மீண்டும் அணைக்கலாம்.
5. App-இல் website-இல் பயன்படுத்திய அதே email/password-ஐப் பயன்படுத்தவும். Email verification-ஐ முதலில் browser-இல் முடித்துவிட்டு app-க்கு திரும்பலாம்.

## Test account மற்றும் cloud sync

1. Website அல்லது APK-ஐத் திறந்து **Create account** அழுத்தி email/password பதிவு செய்யவும்.
2. Supabase confirmation email-இல் உள்ள link-ஐத் திறந்து account-ஐ உறுதிப்படுத்தி, மீண்டும் app-இல் sign in செய்யவும்.
3. ஒரு note சேர்த்து, வேறு browser/phone-இல் அதே email மூலம் sign in செய்து note தோன்றுவதைச் சரிபார்க்கவும். Refresh செய்தாலும் அது இருக்க வேண்டும்.
4. Photo/PDF சேர்த்து signed-in நிலையில் திறக்கவும். Sign out செய்த பின் அதே private file URL-ஐ வேறு account-இல் திறக்க முடியாது.
5. Settings-இல் Tamil/English மற்றும் dark/light மாற்றங்களைச் சோதிக்கவும். இவை ஒவ்வொரு device-இலும் தனித்தனியாக சேமிக்கப்படும்; profile/records/files மட்டும் cloud sync ஆகும்.

## Local development (கணினியில்)

```bash
cp .env.example .env.local
# .env.local-இல் உங்கள் Supabase publishable/anon key-ஐ இடுங்கள்.
npm install
npm run dev
```

`http://localhost:5173` திறக்கவும். Android project-ஐ உள்ளூரில் முதல் முறை உருவாக்க: `npx cap add android`, பின்னர் `npm run cap:sync`; Android Studio தேவை. GitHub APK workflow இவற்றை GitHub-hosted runner-இல் தானாகச் செய்கிறது.

## Notes and limits

- தனிப்பட்ட pages-க்கு `noindex` metadata உள்ளது; இது search indexing-ஐத் தவிர்க்கும், அணுகல் கட்டுப்பாடு அல்ல. பாதுகாப்பை Supabase Auth + PostgreSQL RLS + private bucket policies வழங்குகின்றன.
- Supabase publishable/anon key frontend bundle-இல் தெரியும்; இது எதிர்பார்க்கப்பட்டதே. RLS இல்லாமல் அதை deploy செய்யாதீர்கள்.
- GitHub Actions Variables அமைக்கப்படாவிட்டால் website/APK build Supabase-க்கு இணைக்காது.
- Upload-கள் 50 MB வரை அனுமதிக்கப்படுகின்றன. Migration `rajendran-files` bucket-ஐ உருவாக்கி private-ஆக வைக்கும்.
- SQL-ஐ இயக்குவதற்கு முன் உங்கள் project-இன் table schema-வை உறுதிப்படுத்தவும்; migration-ஐ மீண்டும் இயக்குவது பாதுகாப்பானது.
