import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowDownToLine, ArrowLeft, BookHeart, BriefcaseBusiness, Check, ChevronDown,
  CircleUserRound, Clapperboard, ContactRound, FileText, Heart, Images,
  LayoutDashboard, LoaderCircle, LogOut, Menu, Moon, NotebookPen, Plus, Search,
  Settings2, ShieldCheck, Sparkles, Sun, Target, Upload, X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { sectionConfigs, sectionItems } from './lib/data';
import {
  deleteStoredFile, getProfile, getRecords, getSignedFileUrl, removeRecord,
  renameStoredFile, saveProfile, saveRecord, toggleFavorite, uploadFile,
} from './lib/records';
import { supabase, supabaseConfigured } from './lib/supabase';
import type { PersonalRecord, RecordData, SectionConfig, SectionId, UserProfile } from './lib/types';
import { useAuth } from './auth/useAuth';

const icons: Record<string, LucideIcon> = {
  LayoutDashboard, CircleUserRound, NotebookPen, ContactRound, Sparkles, BookHeart,
  Images, Clapperboard, FileText, BriefcaseBusiness, Target, Settings2,
};
const translations = {
  en: {
    overview: 'Overview', profile: 'My Profile', notes: 'My Notes', contacts: 'My Contacts',
    skills: 'My Skills', story: 'Life Story', photos: 'My Photos', videos: 'My Videos',
    documents: 'Documents', projects: 'My Projects', goals: 'My Goals', settings: 'Settings',
    welcome: 'Your personal space, all in one place.', search: 'Search everything...',
    add: 'Add new', recent: 'Recently updated', empty: 'Nothing here yet',
    emptyHint: 'Add your first item and it will be safely synced to your account.',
    save: 'Save changes', cancel: 'Cancel', edit: 'Edit', delete: 'Delete',
    signOut: 'Sign out', appearance: 'Appearance', language: 'Language',
    dark: 'Dark mode', light: 'Light mode', favorites: 'Favorites', all: 'All',
    private: 'Private cloud storage', loading: 'Loading your private space...',
  },
  ta: {
    overview: 'கண்ணோட்டம்', profile: 'என் சுயவிவரம்', notes: 'என் குறிப்புகள்', contacts: 'என் தொடர்புகள்',
    skills: 'என் திறன்கள்', story: 'வாழ்க்கைக் கதை', photos: 'என் புகைப்படங்கள்', videos: 'என் வீடியோக்கள்',
    documents: 'ஆவணங்கள்', projects: 'என் திட்டங்கள்', goals: 'என் இலக்குகள்', settings: 'அமைப்புகள்',
    welcome: 'உங்கள் தனிப்பட்ட இடம் — அனைத்தும் ஒரே இடத்தில்.', search: 'அனைத்தையும் தேடுங்கள்...',
    add: 'புதிதாகச் சேர்', recent: 'சமீபத்தில் புதுப்பிக்கப்பட்டவை', empty: 'இன்னும் எதுவும் இல்லை',
    emptyHint: 'முதல் உருப்படியைச் சேர்க்கவும்; அது உங்கள் கணக்கில் பாதுகாப்பாக ஒத்திசைக்கப்படும்.',
    save: 'மாற்றங்களைச் சேமி', cancel: 'ரத்து செய்', edit: 'திருத்து', delete: 'நீக்கு',
    signOut: 'வெளியேறு', appearance: 'தோற்றம்', language: 'மொழி',
    dark: 'இருண்ட பயன்முறை', light: 'ஒளி பயன்முறை', favorites: 'பிடித்தவை', all: 'அனைத்தும்',
    private: 'தனிப்பட்ட மேக சேமிப்பு', loading: 'உங்கள் தனிப்பட்ட இடம் ஏற்றப்படுகிறது...',
  },
} as const;
type Language = keyof typeof translations;
type Translation = { [Key in keyof typeof translations.en]: string };

function App() {
  const { session, loading, authError, recovery, setAuthError, signOut } = useAuth();
  const [section, setSection] = useState<SectionId>('overview');
  const [records, setRecords] = useState<PersonalRecord[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [toast, setToast] = useState('');
  const [query, setQuery] = useState('');
  const [dark, setDark] = useState(() => localStorage.getItem('rajendran-theme') !== 'light');
  const [language, setLanguage] = useState<Language>(() =>
    localStorage.getItem('rajendran-language') === 'ta' ? 'ta' : 'en');
  const [modal, setModal] = useState<SectionConfig | 'profile' | null>(null);
  const [editing, setEditing] = useState<PersonalRecord | null>(null);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);
  const t: Translation = translations[language];
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const requested = location.pathname.replace(/^\//, '') as SectionId;
    if (sectionItems.some((item) => item.id === requested)) setSection(requested);
  }, [location.pathname]);

  useEffect(() => {
    if (recovery) setResettingPassword(true);
  }, [recovery]);

  const refresh = useCallback(async () => {
    if (!session?.user) return;
    setBusy(true);
    try {
      const [nextRecords, nextProfile] = await Promise.all([
        getRecords(), getProfile(session.user),
      ]);
      setRecords(nextRecords);
      setProfile(nextProfile);
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Unable to load your data.');
    } finally {
      setBusy(false);
    }
  }, [session?.user]);

  useEffect(() => {
    if (session) void refresh();
  }, [session, refresh]);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    localStorage.setItem('rajendran-theme', dark ? 'dark' : 'light');
  }, [dark]);

  useEffect(() => {
    localStorage.setItem('rajendran-language', language);
  }, [language]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        document.querySelector<HTMLInputElement>('#global-search')?.focus();
      }
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  if (loading) return <Centered><LoaderCircle className="spin" /> {t.loading}</Centered>;
  if (!session) {
    return <AuthScreen
      configured={supabaseConfigured}
      error={authError}
      clearError={() => setAuthError('')}
      onLanguage={setLanguage}
      language={language}
    />;
  }
  if (resettingPassword) {
    return <ResetPassword onBack={() => setResettingPassword(false)} onDone={() => {
      setResettingPassword(false);
      setToast('Password updated.');
    }} />;
  }

  const activeItem = sectionItems.find((item) => item.id === section);
  const currentConfig = sectionConfigs.find((item) => item.id === section);
  const filteredRecords = records.filter((item) => {
    const matchesSection = !currentConfig || item.section === currentConfig.id;
    const matchesQuery = !query || `${item.title} ${item.category} ${JSON.stringify(item.data)}`
      .toLowerCase().includes(query.toLowerCase());
    return matchesSection && matchesQuery && (!favoriteOnly || item.is_favorite);
  });
  if (currentConfig?.id === 'story') {
    filteredRecords.sort((a, b) =>
      String(b.data.date ?? b.updated_at).localeCompare(String(a.data.date ?? a.updated_at)));
  }
  const goTo = (nextSection: SectionId) => {
    setSection(nextSection);
    setQuery('');
    setFavoriteOnly(false);
    setMobileMenu(false);
    navigate(`/${nextSection}`, { replace: true });
  };
  const startCreate = () => {
    if (section === 'profile') setModal('profile');
    else if (currentConfig) {
      setEditing(null);
      setModal(currentConfig);
    }
  };
  const doDelete = async (item: PersonalRecord) => {
    if (!window.confirm(`Delete “${item.title}”? This cannot be undone.`)) return;
    setBusy(true);
    try {
      await removeRecord(item.id);
      setRecords((old) => old.filter((record) => record.id !== item.id));
      setToast('Item deleted.');
      if (typeof item.data.path === 'string') {
        try {
          await deleteStoredFile(item.data.path);
        } catch (error) {
          const detail = error instanceof Error ? error.message : 'unknown storage error';
          setToast(`Record deleted, but its file could not be removed: ${detail}`);
        }
      }
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Could not delete item.');
    } finally {
      setBusy(false);
    }
  };
  const doFavorite = async (item: PersonalRecord) => {
    try {
      await toggleFavorite(item);
      setRecords((old) => old.map((record) => record.id === item.id
        ? { ...record, is_favorite: !record.is_favorite } : record));
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Could not update favorite.');
    }
  };
  const saveItem = async (title: string, category: string, data: RecordData, file?: File) => {
    if (!currentConfig || !session.user) return;
    setBusy(true);
    let uploadedPath: string | undefined;
    try {
      let finalData = { ...data };
      if (file) {
        setUploadProgress(0);
        setToast('Uploading file securely…');
        const uploaded = await uploadFile(session.user, file, currentConfig.id, setUploadProgress);
        uploadedPath = uploaded.path;
        finalData = { ...finalData, path: uploaded.path, file_type: file.type, file_size: file.size };
      }
      const result = await saveRecord(
        session.user, currentConfig.id, title.trim(), category.trim(), finalData, editing?.id,
      );
      uploadedPath = undefined;
      setRecords((old) => editing
        ? old.map((item) => item.id === result.id ? result : item)
        : [result, ...old]);
      setModal(null);
      setEditing(null);
      setToast('Saved and synced to your account.');
      if (file && editing && typeof editing.data.path === 'string') {
        try {
          await deleteStoredFile(editing.data.path);
        } catch (error) {
          const detail = error instanceof Error ? error.message : 'unknown storage error';
          setToast(`Saved successfully, but the previous file could not be removed: ${detail}`);
        }
      }
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Could not save item.';
      if (uploadedPath) {
        try {
          await deleteStoredFile(uploadedPath);
        } catch (cleanupError) {
          const cleanupDetail = cleanupError instanceof Error ? cleanupError.message : 'unknown storage error';
          setToast(`${detail} The uploaded file also could not be cleaned up: ${cleanupDetail}`);
          return;
        }
      }
      setToast(detail);
    } finally {
      setUploadProgress(null);
      setBusy(false);
    }
  };
  const saveUserProfile = async (nextProfile: UserProfile, avatar?: File) => {
    if (!session.user) return;
    setBusy(true);
    let uploadedPath: string | undefined;
    try {
      let profileToSave = nextProfile;
      if (avatar) {
        setUploadProgress(0);
        const uploaded = await uploadFile(session.user, avatar, 'photos', setUploadProgress);
        uploadedPath = uploaded.path;
        profileToSave = { ...nextProfile, avatar_path: uploaded.path };
      }
      const saved = await saveProfile(profileToSave);
      uploadedPath = undefined;
      setProfile(saved);
      setModal(null);
      setToast('Profile saved and synced.');
      if (avatar && profile?.avatar_path) {
        try {
          await deleteStoredFile(profile.avatar_path);
        } catch (error) {
          const detail = error instanceof Error ? error.message : 'unknown storage error';
          setToast(`Profile saved, but the previous photo could not be removed: ${detail}`);
        }
      }
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Could not save profile.';
      if (uploadedPath) {
        try {
          await deleteStoredFile(uploadedPath);
        } catch (cleanupError) {
          const cleanupDetail = cleanupError instanceof Error ? cleanupError.message : 'unknown storage error';
          setToast(`${detail} The uploaded photo also could not be cleaned up: ${cleanupDetail}`);
          return;
        }
      }
      setToast(detail);
    } finally {
      setUploadProgress(null);
      setBusy(false);
    }
  };
  const onRename = async (item: PersonalRecord) => {
    const title = window.prompt('New name', item.title);
    if (!title?.trim() || title.trim() === item.title) return;
    setBusy(true);
    try {
      const newData = { ...item.data };
      if (typeof newData.path === 'string') {
        newData.path = await renameStoredFile(newData.path, title.trim());
      }
      const updated = await saveRecord(
        session.user, item.section, title.trim(), item.category, newData, item.id,
      );
      setRecords((old) => old.map((entry) => entry.id === updated.id ? updated : entry));
      setToast('Renamed successfully.');
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Could not rename item.');
    } finally {
      setBusy(false);
    }
  };
  const settings = section === 'settings';
  const profileSection = section === 'profile';
  const isContentSection = Boolean(currentConfig);

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? 'sidebar-open' : ''}`}>
        <div className="brand-row">
          <div className="brand-mark">R</div>
          <div><strong>RAJENDRAN</strong><small>PERSONAL SPACE</small></div>
          <button className="icon-button sidebar-close" onClick={() => setMobileMenu(false)} aria-label="Close menu"><X size={18} /></button>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {sectionItems.map((item) => {
            const Icon = icons[item.icon] ?? LayoutDashboard;
            return <button key={item.id} className={`nav-item ${section === item.id ? 'active' : ''}`}
              onClick={() => goTo(item.id)}>
              <Icon size={18} strokeWidth={1.8} /><span>{t[item.id]}</span>
              {item.id === 'notes' && records.some((record) => record.section === 'notes' && record.is_favorite)
                && <span className="nav-dot" />}
            </button>;
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="secure-note"><ShieldCheck size={17} /><span>{t.private}<small>Synced across your devices</small></span></div>
          <button className="user-mini" onClick={() => goTo('profile')}>
            {profile?.avatar_path
              ? <Avatar path={profile.avatar_path} name={profile.full_name} />
              : <div className="avatar-fallback">{(profile?.full_name || session.user.email || 'R')[0].toUpperCase()}</div>}
            <span><strong>{profile?.full_name || session.user.email?.split('@')[0]}</strong><small>{session.user.email}</small></span>
            <ChevronDown size={15} />
          </button>
        </div>
      </aside>
      {mobileMenu && <button className="scrim" aria-label="Close menu" onClick={() => setMobileMenu(false)} />}
      <main className="main-panel">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button mobile-menu-button" aria-label="Open menu" onClick={() => setMobileMenu(true)}><Menu size={21} /></button>
            <div className="breadcrumbs"><span>Personal space</span><span>/</span><strong>{activeItem ? t[activeItem.id] : t.overview}</strong></div>
          </div>
          <div className="topbar-actions">
            <label className="search-box">
              <Search size={17} />
              <input id="global-search" value={query} onChange={(event) => setQuery(event.target.value)}
                placeholder={t.search} />
              <kbd>⌘ K</kbd>
            </label>
            <button className="icon-button" title={dark ? t.light : t.dark} onClick={() => setDark(!dark)}>
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button className="language-button" onClick={() => setLanguage(language === 'en' ? 'ta' : 'en')}>
              {language === 'en' ? 'தமிழ்' : 'English'}
            </button>
            <button className="icon-button" title={t.signOut} onClick={() => void signOut()}><LogOut size={18} /></button>
          </div>
        </header>

        <div className="page-content">
          {section === 'overview' && <Overview
            records={records} profile={profile} userEmail={session.user.email ?? ''}
            onNavigate={goTo} onAdd={(config) => { setEditing(null); setModal(config); }}
            t={t} language={language}
          />}
          {profileSection && <ProfilePage
            profile={profile} onEdit={() => setModal('profile')} email={session.user.email ?? ''}
            t={t}
          />}
          {settings && <SettingsPage
            dark={dark} setDark={setDark} language={language} setLanguage={setLanguage} t={t}
            email={session.user.email ?? ''} onSignOut={() => void signOut()}
          />}
          {isContentSection && currentConfig && <section className="content-page">
            <div className="page-heading">
              <div>
                <div className="eyebrow">YOUR COLLECTION</div>
                <h1>{t[currentConfig.id]}</h1>
                <p>Private, searchable, and synced to your account.</p>
              </div>
              <button className="primary-button" onClick={startCreate}><Plus size={17} /> {t.add}</button>
            </div>
            <div className="collection-tools">
              <div className="result-count">{filteredRecords.length} {filteredRecords.length === 1 ? currentConfig.singular.toLowerCase() : `${currentConfig.singular.toLowerCase()}s`}</div>
              <button className={`filter-button ${favoriteOnly ? 'selected' : ''}`} onClick={() => setFavoriteOnly(!favoriteOnly)}>
                <Heart size={15} fill={favoriteOnly ? 'currentColor' : 'none'} /> {favoriteOnly ? t.favorites : t.all}
              </button>
            </div>
            {busy && <div className="inline-loading"><LoaderCircle className="spin" size={16} /> Syncing…</div>}
            {!filteredRecords.length ? <EmptyState title={t.empty} hint={query ? 'Try another search.' : t.emptyHint}
              onAdd={startCreate} addText={t.add} /> :
              <div className={`record-grid ${currentConfig.id === 'photos' ? 'photo-grid' : ''} ${currentConfig.id === 'story' ? 'story-timeline' : ''}`}>
                {filteredRecords.map((item) => <RecordCard key={item.id} item={item} config={currentConfig}
                  onEdit={() => { setEditing(item); setModal(currentConfig); }}
                  onDelete={() => void doDelete(item)} onFavorite={() => void doFavorite(item)}
                  onRename={() => void onRename(item)} />)}
              </div>}
          </section>}
        </div>
        <footer className="footer"><span>RAJENDRAN · Your data belongs to you</span><span><ShieldCheck size={13} /> Private by design</span></footer>
      </main>
      {modal === 'profile' && profile && <ProfileModal profile={profile} busy={busy}
        onClose={() => setModal(null)} onSave={(value, avatar) => void saveUserProfile(value, avatar)} />}
      {modal && modal !== 'profile' && <RecordModal config={modal} item={editing} busy={busy}
        onClose={() => { setModal(null); setEditing(null); }}
        onSave={(title, category, data, file) => void saveItem(title, category, data, file)} />}
      {toast && <div role="status" className={`toast ${toast.includes('Could not') || toast.includes('Unable') ? 'toast-error' : ''}`}>
        {toast.includes('Upload') ? <Upload size={17} className="spin" /> : <Check size={17} />}
        <span>{toast}{uploadProgress !== null && ` ${uploadProgress}%`}</span>
        {uploadProgress !== null && <span className="upload-progress"><span style={{ width: `${uploadProgress}%` }} /></span>}
        <button onClick={() => setToast('')} aria-label="Dismiss"><X size={15} /></button>
      </div>}
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        {(['overview', 'notes', 'photos', 'projects', 'settings'] as SectionId[]).map((id) => {
          const item = sectionItems.find((nav) => nav.id === id)!;
          const Icon = icons[item.icon];
          return <button key={id} className={section === id ? 'selected' : ''} onClick={() => goTo(id)}>
            <Icon size={19} /><span>{t[id]}</span>
          </button>;
        })}
      </nav>
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="centered-screen">{children}</div>;
}

function AuthScreen(props: {
  configured: boolean; error: string; clearError: () => void;
  onLanguage: (language: Language) => void;
  language: Language;
}) {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const isTa = props.language === 'ta';
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setMessage('');
    props.clearError();
    setBusy(true);
    try {
      if (!props.configured) throw new Error('Set VITE_SUPABASE_ANON_KEY in your environment before signing in.');
      if (mode === 'register') {
        const { error: authError } = await supabase.auth.signUp({
          email: email.trim(), password, options: {
            data: { full_name: name },
            ...(Capacitor.isNativePlatform() ? {} : { emailRedirectTo: window.location.href }),
          },
        });
        if (authError) throw authError;
        setMessage('Account created. Check your email and confirm your address before signing in.');
      } else if (mode === 'forgot') {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          ...(Capacitor.isNativePlatform() ? {} : { redirectTo: window.location.href }),
        });
        if (authError) throw authError;
        setMessage('Password reset link sent. Check your email.');
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) throw authError;
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };
  const heading = mode === 'register' ? (isTa ? 'கணக்கை உருவாக்குங்கள்' : 'Create your account')
    : mode === 'forgot' ? 'Reset your password'
      : (isTa ? 'மீண்டும் வரவேற்கிறோம்' : 'Welcome back');
  return <div className="auth-shell">
    <div className="auth-visual">
      <div className="auth-brand"><div className="brand-mark">R</div><strong>RAJENDRAN</strong></div>
      <div className="visual-copy">
        <div className="eyebrow">A SPACE THAT’S YOURS</div>
        <h1>Your life,<br /><span>beautifully</span><br />in one place.</h1>
        <p>Keep your memories, plans and important details close — safely synced wherever you go.</p>
        <div className="visual-pills"><span><ShieldCheck size={15} /> Private by design</span><span><Sparkles size={15} /> Made for you</span></div>
      </div>
      <div className="visual-bottom">Your personal cloud, ready when you are.</div>
      <div className="orb orb-one" /><div className="orb orb-two" />
    </div>
    <div className="auth-form-side">
      <div className="auth-language">
        <button onClick={() => props.onLanguage(props.language === 'en' ? 'ta' : 'en')}>
          {isTa ? 'English' : 'தமிழ்'}
        </button>
      </div>
      <form className="auth-card" onSubmit={(event) => void submit(event)}>
        <div className="auth-mobile-brand"><div className="brand-mark">R</div><strong>RAJENDRAN</strong></div>
        <div className="eyebrow">{mode === 'register' ? 'GET STARTED' : mode === 'forgot' ? 'ACCOUNT RECOVERY' : 'YOUR PRIVATE SPACE'}</div>
        <h2>{heading}</h2>
        <p className="auth-subtitle">{mode === 'register' ? 'Create an account to start safely syncing your data.' : mode === 'forgot' ? 'We’ll email you a secure link to choose a new password.' : 'Sign in to continue to your personal dashboard.'}</p>
        {!props.configured && <div className="message-box error">Configure the Supabase publishable key to connect your account.</div>}
        {error && <div className="message-box error">{authErrorMessage(error, isTa)}</div>}
        {props.error && <div className="message-box error">{props.error}</div>}
        {message && <div className="message-box success">{message}</div>}
        {mode === 'register' && <Field label="Full name" value={name} onChange={setName} required />}
        <Field label="Email address" type="email" value={email} onChange={setEmail} required autoComplete="email" />
        {mode !== 'forgot' && <Field label="Password" type="password" value={password} onChange={setPassword}
          required minLength={mode === 'register' ? 8 : undefined}
          autoComplete={mode === 'register' ? 'new-password' : 'current-password'} />}
        {mode === 'login' && <div className="auth-aux"><span>Protected with Supabase Auth</span>
          <button type="button" onClick={() => { setMode('forgot'); setMessage(''); setError(''); }}>Forgot password?</button></div>}
        <button className="primary-button auth-submit" type="submit" disabled={busy}>
          {busy ? <LoaderCircle className="spin" size={17} /> : null}
          {busy ? 'Please wait…' : mode === 'register' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : 'Sign in securely'}
        </button>
        <div className="auth-switch">
          {mode === 'register' ? 'Already have an account?' : 'New to RAJENDRAN?'}
          <button type="button" onClick={() => { setMode(mode === 'register' ? 'login' : 'register'); setMessage(''); setError(''); }}>
            {mode === 'register' ? 'Sign in' : 'Create account'}
          </button>
        </div>
      </form>
      <div className="auth-legal">Your account is protected by row-level security. Only you can access your data.</div>
    </div>
  </div>;
}

function authErrorMessage(error: unknown, isTa: boolean): string {
  const message = error instanceof Error ? error.message : 'Authentication failed.';
  const normalized = message.toLowerCase();
  if (normalized.includes('invalid login credentials')) {
    return isTa
      ? 'மின்னஞ்சல் அல்லது கடவுச்சொல் பொருந்தவில்லை. கணக்கு இல்லையெனில் “Create account” மூலம் பதிவு செய்யுங்கள்; கடவுச்சொல் மறந்தால் “Forgot password?” என்பதைத் தேர்வு செய்யுங்கள்.'
      : 'The email or password does not match an account. If you have not registered, choose “Create account”; if you forgot your password, use “Forgot password?”.';
  }
  if (normalized.includes('email not confirmed')) {
    return isTa
      ? 'உங்கள் மின்னஞ்சலை உறுதிப்படுத்தவில்லை. முதலில் வந்த உறுதிப்படுத்தல் இணைப்பைத் திறந்து, மீண்டும் உள்நுழையவும்.'
      : 'Your email is not confirmed yet. Open the confirmation link in your email, then sign in again.';
  }
  return message;
}

function ResetPassword({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    const { error: authError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (authError) setError(authError.message);
    else onDone();
  };
  return <Centered><form className="auth-card reset-card" onSubmit={(event) => void submit(event)}>
    <button type="button" className="back-button" onClick={onBack}><ArrowLeft size={16} /> Back</button>
    <div className="eyebrow">ACCOUNT RECOVERY</div><h2>Choose a new password</h2>
    <p className="auth-subtitle">Use at least 8 characters for your new password.</p>
    {error && <div className="message-box error">{error}</div>}
    <Field label="New password" type="password" value={password} onChange={setPassword} minLength={8} required autoComplete="new-password" />
    <button className="primary-button auth-submit" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</button>
  </form></Centered>;
}

function Field(props: {
  label: string; value: string; onChange: (value: string) => void; type?: string;
  required?: boolean; minLength?: number; autoComplete?: string; placeholder?: string;
}) {
  return <label className="form-field"><span>{props.label}</span>
    <input type={props.type ?? 'text'} value={props.value} onChange={(event) => props.onChange(event.target.value)}
      required={props.required} minLength={props.minLength} autoComplete={props.autoComplete} placeholder={props.placeholder} />
  </label>;
}

function Overview(props: {
  records: PersonalRecord[]; profile: UserProfile | null; userEmail: string;
  onNavigate: (id: SectionId) => void; onAdd: (config: SectionConfig) => void;
  t: Translation; language: Language;
}) {
  const counts = useMemo(() => props.records.reduce<Record<string, number>>((result, item) => {
    result[item.section] = (result[item.section] ?? 0) + 1;
    return result;
  }, {}), [props.records]);
  const recent = props.records.slice(0, 4);
  const greeting = props.profile?.full_name ? `Welcome back, ${props.profile.full_name.split(' ')[0]}.` : 'Welcome to your space.';
  return <section className="overview-page">
    <div className="welcome-banner">
      <div className="welcome-copy"><div className="eyebrow">YOUR LIFE, IN SYNC</div>
        <h1>{greeting}</h1><p>{props.t.welcome}</p>
        <div className="welcome-account"><span className="online-dot" /> {props.userEmail} <span>·</span> Private and synced</div>
      </div>
      <div className="welcome-art"><div className="art-ring ring-a" /><div className="art-ring ring-b" /><div className="art-card"><Sparkles size={24} /><strong>All yours.</strong><span>Everywhere you go.</span></div></div>
    </div>
    <div className="section-heading"><div><h2>Your collections</h2><p>Everything you care about, organized.</p></div></div>
    <div className="collection-grid">
      {sectionConfigs.map((config, index) => {
        const Icon = icons[config.icon];
        return <button key={config.id} className={`collection-card collection-color-${index % 5}`}
          onClick={() => props.onNavigate(config.id)}>
          <div className="collection-icon"><Icon size={19} /></div>
          <div className="collection-meta"><strong>{props.t[config.id]}</strong><span>{counts[config.id] ?? 0} items</span></div>
          <ArrowLeft className="collection-arrow" size={17} />
        </button>;
      })}
    </div>
    <div className="overview-lower">
      <div className="panel recent-panel">
        <div className="panel-heading"><div><h2>{props.t.recent}</h2><p>Your latest updates.</p></div>
          <button className="text-button" onClick={() => props.onNavigate('notes')}>View all <ArrowLeft size={14} className="right-arrow" /></button></div>
        {!recent.length ? <div className="recent-empty"><div className="empty-orb"><NotebookPen size={22} /></div><strong>Make this space yours</strong>
          <span>Create a note, save a memory or start a goal.</span>
          <button className="primary-button compact" onClick={() => props.onAdd(sectionConfigs[0])}><Plus size={15} /> {props.t.add}</button>
        </div> : <div className="recent-list">{recent.map((item) => {
          const config = sectionConfigs.find((value) => value.id === item.section);
          const Icon = icons[config?.icon ?? 'NotebookPen'];
          return <button key={item.id} className="recent-item" onClick={() => props.onNavigate(item.section)}>
            <div className="recent-icon"><Icon size={17} /></div>
            <span><strong>{item.title}</strong><small>{config ? props.t[config.id] : item.category || 'Personal'}</small></span>
            <time>{new Date(item.updated_at).toLocaleDateString(props.language === 'ta' ? 'ta-IN' : 'en-US', { month: 'short', day: 'numeric' })}</time>
          </button>;
        })}</div>}
      </div>
      <div className="panel quick-panel">
        <div className="panel-heading"><div><h2>Quick capture</h2><p>Start with a small step.</p></div><span className="sparkle-mark"><Sparkles size={16} /></span></div>
        {sectionConfigs.slice(0, 4).map((config) => {
          const Icon = icons[config.icon];
          return <button key={config.id} className="quick-action" onClick={() => props.onAdd(config)}>
            <span className="quick-icon"><Icon size={16} /></span><span>{props.t[config.id]}</span><Plus size={15} />
          </button>;
        })}
      </div>
    </div>
  </section>;
}

function ProfilePage({ profile, onEdit, email, t }: {
  profile: UserProfile | null; onEdit: () => void; email: string; t: Translation;
}) {
  return <section className="content-page">
    <div className="page-heading"><div><div className="eyebrow">YOUR ACCOUNT</div><h1>{t.profile}</h1>
      <p>A little about the person behind this space.</p></div>
      <button className="primary-button" onClick={onEdit}>Edit profile</button></div>
    <div className="profile-card">
      <div className="profile-cover"><div className="profile-cover-glow" /></div>
      <div className="profile-main">
        <div className="profile-avatar">{profile?.avatar_path ? <Avatar path={profile.avatar_path} name={profile.full_name} /> :
          <div className="profile-placeholder">{(profile?.full_name || email)[0]?.toUpperCase()}</div>}</div>
        <div className="profile-info"><h2>{profile?.full_name || 'Your name'}</h2><p>{profile?.occupation || 'Add your occupation'}</p></div>
        <div className="profile-badge"><ShieldCheck size={14} /> Private profile</div>
      </div>
      <div className="profile-details">
        <ProfileDetail label="Email address" value={email} />
        <ProfileDetail label="Date of birth" value={profile?.date_of_birth || '—'} />
        <ProfileDetail label="Country" value={profile?.country || '—'} />
        <ProfileDetail label="Occupation" value={profile?.occupation || '—'} />
        <div className="profile-detail wide"><span>About me</span><p>{profile?.about || 'Add a few words about yourself.'}</p></div>
      </div>
    </div>
  </section>;
}

function ProfileDetail({ label, value }: { label: string; value: string }) {
  return <div className="profile-detail"><span>{label}</span><strong>{value}</strong></div>;
}

function SettingsPage({ dark, setDark, language, setLanguage, t, email, onSignOut }: {
  dark: boolean; setDark: (value: boolean) => void; language: Language; setLanguage: (value: Language) => void;
  t: Translation; email: string; onSignOut: () => void;
}) {
  return <section className="content-page">
    <div className="page-heading"><div><div className="eyebrow">PREFERENCES</div><h1>{t.settings}</h1>
      <p>Make your personal space feel right.</p></div></div>
    <div className="settings-card">
      <div className="settings-section-title"><div className="settings-section-icon"><Sun size={18} /></div><div><strong>{t.appearance}</strong><small>Choose how RAJENDRAN looks on this device.</small></div></div>
      <div className="setting-row"><div><strong>{t.dark}</strong><span>{dark ? 'A calm, low-light palette.' : 'A bright, clean palette.'}</span></div>
        <button className={`toggle ${dark ? 'on' : ''}`} role="switch" aria-checked={dark} onClick={() => setDark(!dark)}><span /></button></div>
      <div className="settings-section-title separated"><div className="settings-section-icon"><Sparkles size={18} /></div><div><strong>{t.language}</strong><small>Choose your preferred language.</small></div></div>
      <div className="setting-row"><div><strong>Display language</strong><span>{language === 'en' ? 'English' : 'தமிழ்'}</span></div>
        <div className="segmented"><button className={language === 'en' ? 'active' : ''} onClick={() => setLanguage('en')}>English</button><button className={language === 'ta' ? 'active' : ''} onClick={() => setLanguage('ta')}>தமிழ்</button></div></div>
      <div className="settings-section-title separated"><div className="settings-section-icon"><ShieldCheck size={18} /></div><div><strong>Account & privacy</strong><small>Signed in as {email}</small></div></div>
      <div className="setting-row"><div><strong>Your data is protected</strong><span>Cloud records and files are private to your account.</span></div><span className="privacy-pill"><ShieldCheck size={14} /> RLS enabled</span></div>
      <div className="setting-row signout-row"><div><strong>Sign out</strong><span>End this session on this device.</span></div><button className="outline-button" onClick={onSignOut}><LogOut size={16} /> {t.signOut}</button></div>
    </div>
  </section>;
}

function EmptyState({ title, hint, onAdd, addText }: { title: string; hint: string; onAdd: () => void; addText: string }) {
  return <div className="empty-state"><div className="empty-orb"><Images size={22} /></div><h3>{title}</h3>
    <p>{hint}</p><button className="primary-button compact" onClick={onAdd}><Plus size={15} /> {addText}</button></div>;
}

function RecordCard(props: {
  item: PersonalRecord; config: SectionConfig; onEdit: () => void; onDelete: () => void;
  onFavorite: () => void; onRename: () => void;
}) {
  const isFile = typeof props.item.data.path === 'string';
  const [url, setUrl] = useState('');
  const [fileError, setFileError] = useState('');
  useEffect(() => {
    if (typeof props.item.data.path !== 'string') return;
    let alive = true;
    getSignedFileUrl(props.item.data.path).then((value) => { if (alive) setUrl(value); })
      .catch((error: unknown) => { if (alive) setFileError(error instanceof Error ? error.message : 'Preview unavailable'); });
    return () => { alive = false; };
  }, [props.item.data.path]);
  const video = String(props.item.data.file_type ?? '').startsWith('video/');
  const image = String(props.item.data.file_type ?? '').startsWith('image/');
  return <article className={`record-card ${image ? 'record-photo' : ''}`}>
    {isFile && <div className="record-preview">
      {!url ? <div className="preview-placeholder">{fileError ? <span>{fileError}</span> : <LoaderCircle className="spin" size={18} />}</div>
        : image ? <img src={url} alt={props.item.title} />
          : video ? <video src={url} controls preload="metadata" />
            : <a href={url} target="_blank" rel="noreferrer" className="file-preview-link"><FileText size={32} /><span>Preview / open</span></a>}
      {url && <a className="download-link" href={url} download={props.item.title} aria-label="Download file"><ArrowDownToLine size={16} /></a>}
    </div>}
    <div className="record-card-head">
      <div className="record-title-wrap"><h3>{props.item.title}</h3>
        {props.item.category && <span className="category-chip">{props.item.category}</span>}</div>
      <button className={`favorite-button ${props.item.is_favorite ? 'favorited' : ''}`}
        aria-label={props.item.is_favorite ? 'Remove from favorites' : 'Add to favorites'} onClick={props.onFavorite}>
        <Heart size={16} fill={props.item.is_favorite ? 'currentColor' : 'none'} />
      </button>
    </div>
    <div className="record-body">{Object.entries(props.item.data)
      .filter(([key, value]) => !['path', 'file_type', 'file_size'].includes(key) && value !== null && value !== '')
      .map(([key, value]) => <div key={key} className="record-data-line"><span>{key.replaceAll('_', ' ')}</span><strong>{String(value)}</strong></div>)}
    </div>
    <div className="record-card-footer"><time>Updated {new Date(props.item.updated_at).toLocaleDateString()}</time>
      <div><button className="small-action" onClick={props.onRename} title="Rename"><span>Rename</span></button>
        <button className="small-action" onClick={props.onEdit}>{translations.en.edit}</button>
        <button className="small-action danger-text" onClick={props.onDelete}>{translations.en.delete}</button></div>
    </div>
  </article>;
}

function Avatar({ path, name }: { path: string; name: string }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    let alive = true;
    getSignedFileUrl(path).then((value) => { if (alive) setUrl(value); }).catch(() => undefined);
    return () => { alive = false; };
  }, [path]);
  return url ? <img className="avatar-image" src={url} alt={name} /> : <div className="avatar-fallback">{(name || 'R')[0].toUpperCase()}</div>;
}

function RecordModal({ config, item, busy, onClose, onSave }: {
  config: SectionConfig; item: PersonalRecord | null; busy: boolean; onClose: () => void;
  onSave: (title: string, category: string, data: RecordData, file?: File) => void;
}) {
  const [title, setTitle] = useState(item?.title ?? '');
  const [category, setCategory] = useState(item?.category ?? '');
  const [values, setValues] = useState<RecordData>(item?.data ?? {});
  const [file, setFile] = useState<File>();
  const [fileError, setFileError] = useState('');
  const fileField = config.fields.find((field) => field.type === 'file');
  const setField = (name: string, value: string | number) => setValues((old) => ({ ...old, [name]: value }));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (fileField?.required && !item && !file) { setFileError('Choose a file to upload.'); return; }
    onSave(title, category, values, file);
  };
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <form className="modal-card" onSubmit={submit}>
      <div className="modal-heading"><div><div className="eyebrow">{item ? 'EDIT COLLECTION' : 'NEW COLLECTION ITEM'}</div>
        <h2>{item ? `Edit ${config.singular.toLowerCase()}` : `Add ${config.singular.toLowerCase()}`}</h2></div>
        <button type="button" className="icon-button" aria-label="Close" onClick={onClose}><X size={18} /></button></div>
      <div className="modal-scroll">
        <label className="form-field"><span>{config.id === 'contacts' ? 'Contact name' : config.id === 'story' ? 'Entry title' : config.id === 'skills' ? 'Skill name' : config.id === 'projects' ? 'Project name' : config.id === 'goals' ? 'Goal name' : 'Title'} <b>*</b></span>
          <input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={140} /></label>
        {config.id === 'notes' && <label className="form-field"><span>Category</span><input value={category} onChange={(event) => setCategory(event.target.value)} placeholder="Personal, work, ideas…" /></label>}
        {config.fields.filter((field) => field.type !== 'file').map((field) => <label className="form-field" key={field.name}>
          <span>{field.label}{field.required && <b> *</b>}</span>
          {field.type === 'textarea'
            ? <textarea rows={4} value={String(values[field.name] ?? '')} required={field.required}
                onChange={(event) => setField(field.name, event.target.value)} />
            : <input type={field.type ?? 'text'} value={String(values[field.name] ?? '')}
                required={field.required} min={field.type === 'number' ? 0 : undefined}
                max={field.name === 'progress' ? 100 : undefined}
                onChange={(event) => setField(field.name, field.type === 'number' && event.target.value ? Number(event.target.value) : event.target.value)} />}
        </label>)}
        {fileField && <label className="upload-drop">
          <Upload size={20} /><strong>{file?.name || (item ? 'Select a replacement file (optional)' : 'Choose a file')}</strong>
          <span>Stored privately in your account. Keep individual files under 50 MB.</span>
          <input type="file" accept={config.id === 'photos' || config.id === 'story' ? 'image/*' : config.id === 'videos' ? 'video/*' : '.pdf,.doc,.docx,.txt,.rtf,.xls,.xlsx,.ppt,.pptx,image/*,video/*'}
            onChange={(event) => { setFile(event.target.files?.[0]); setFileError(''); }} />
        </label>}
        {fileError && <div className="message-box error">{fileError}</div>}
        {file && file.size > 50 * 1024 * 1024 && <div className="message-box error">Files must be 50 MB or smaller.</div>}
      </div>
      <div className="modal-footer"><button type="button" className="outline-button" onClick={onClose}>{translations.en.cancel}</button>
        <button className="primary-button" disabled={busy || Boolean(file && file.size > 50 * 1024 * 1024)}>
          {busy ? <LoaderCircle size={16} className="spin" /> : <Check size={16} />}{busy ? 'Saving…' : translations.en.save}</button></div>
    </form>
  </div>;
}

function ProfileModal({ profile, busy, onClose, onSave }: {
  profile: UserProfile; busy: boolean; onClose: () => void;
  onSave: (profile: UserProfile, avatar?: File) => void;
}) {
  const [value, setValue] = useState(profile);
  const [avatar, setAvatar] = useState<File>();
  const set = (key: keyof UserProfile, next: string) => setValue((old) => ({ ...old, [key]: next }));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSave(value, avatar);
  };
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <form className="modal-card" onSubmit={submit}>
      <div className="modal-heading"><div><div className="eyebrow">ABOUT YOU</div><h2>Edit profile</h2></div>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
      <div className="modal-scroll">
        <label className="upload-drop avatar-upload"><CircleUserRound size={20} /><strong>{avatar?.name || 'Choose a profile photo'}</strong><span>JPG, PNG or WEBP</span>
          <input type="file" accept="image/*" onChange={(event) => setAvatar(event.target.files?.[0])} /></label>
        <label className="form-field"><span>Full name</span><input value={value.full_name} onChange={(event) => set('full_name', event.target.value)} /></label>
        <label className="form-field"><span>Date of birth</span><input type="date" value={value.date_of_birth} onChange={(event) => set('date_of_birth', event.target.value)} /></label>
        <label className="form-field"><span>Country</span><input value={value.country} onChange={(event) => set('country', event.target.value)} /></label>
        <label className="form-field"><span>Occupation</span><input value={value.occupation} onChange={(event) => set('occupation', event.target.value)} /></label>
        <label className="form-field"><span>About me</span><textarea rows={4} value={value.about} onChange={(event) => set('about', event.target.value)} /></label>
      </div>
      <div className="modal-footer"><button type="button" className="outline-button" onClick={onClose}>{translations.en.cancel}</button>
        <button className="primary-button" disabled={busy}>{busy ? <LoaderCircle size={16} className="spin" /> : <Check size={16} />}Save profile</button></div>
    </form>
  </div>;
}

export default App;
