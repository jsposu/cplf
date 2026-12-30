import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { STRINGS } from './i18n.js';
import { AmbientCanvas } from './components/AmbientCanvas.jsx';
import { Navbar } from './components/Navbar.jsx';
import { NewsSection } from './components/NewsSection.jsx';
import { TechNewsSection } from './components/TechNewsSection.jsx';
import { PodcastsSection } from './components/PodcastsSection.jsx';
import { ForumSection } from './components/ForumSection.jsx';
import { ThreatPulseSection } from './components/ThreatPulseSection.jsx';
import { VulnerabilitiesSection } from './components/VulnerabilitiesSection.jsx';
import { ArticleModal } from './components/ArticleModal.jsx';
import { CveModal } from './components/CveModal.jsx';
import { SearchModal } from './components/SearchModal.jsx';
import { AuthModal } from './components/AuthModal.jsx';
import { ProfileModal } from './components/ProfileModal.jsx';
import { Footer } from './components/Footer.jsx';
import { DashboardMode } from './components/DashboardMode.jsx';
import { computePersonalAlerts } from './utils/stackMatch.js';
import {
  apiGetDashboard,
  apiGetSession,
  apiOnAuthStateChange,
  apiRefreshLiveTelemetry,
  apiUpdateProfile,
} from './utils/api.js';

const BOOKMARKS_KEY = 'cplf_bookmarks_v1';
const THEME_KEY = 'cplf_theme_v1';
const LANG_KEY = 'cplf_lang_v1';

export default function App() {
  const [lang, setLang] = useState(() => localStorage.getItem(LANG_KEY) || 'es');
  const [theme, setTheme] = useState(() => localStorage.getItem(THEME_KEY) || 'dark');
  const [bookmarks, setBookmarks] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(BOOKMARKS_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [user, setUser] = useState(null);
  const [oauthConfigured, setOauthConfigured] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileTab, setProfileTab] = useState('profile');

  const [selectedArticle, setSelectedArticle] = useState(null);
  const [selectedCve, setSelectedCve] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [dashboardMode, setDashboardMode] = useState(() => {
    try {
      return new URLSearchParams(window.location.search).get('mode') === 'dashboard';
    } catch {
      return false;
    }
  });

  const t = STRINGS[lang] || STRINGS.es;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
    localStorage.setItem(LANG_KEY, lang);
  }, [lang]);

  useEffect(() => {
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks));
  }, [bookmarks]);

  const loadSession = useCallback(async () => {
    try {
      const json = await apiGetSession();
      setUser(json.user || null);
      setOauthConfigured(Boolean(json.oauthConfigured));
    } catch {
      // Non-fatal
    }
  }, []);

  const loadDashboard = useCallback(async ({ refresh = false } = {}) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const json = await apiGetDashboard({ refresh });
      setData(json);
    } catch (err) {
      setError(err.message || 'Fetch failed');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
    loadDashboard();
    const unsub = apiOnAuthStateChange((profile, event) => {
      setUser(profile || null);
      if (event === 'SIGNED_IN' && profile && (!profile.interests || profile.interests.length === 0)) {
        setProfileTab('stack');
        setProfileOpen(true);
      }
    });
    const timer = window.setInterval(() => loadDashboard(), 5 * 60 * 1000);
    return () => {
      unsub();
      window.clearInterval(timer);
    };
  }, [loadDashboard, loadSession]);

  const personalAlerts = useMemo(
    () =>
      computePersonalAlerts({
        news: data?.news || [],
        vulnerabilities: data?.vulnerabilities || {},
        interests: user?.interests || [],
      }),
    [data?.news, data?.vulnerabilities, user?.interests]
  );

  const unreadCount = useMemo(() => {
    const readSet = new Set(user?.readAlertIds || []);
    return personalAlerts.filter((a) => !readSet.has(a.id)).length;
  }, [personalAlerts, user?.readAlertIds]);

  const markAlertsRead = useCallback(
    async (ids) => {
      if (!user || !ids.length) return;
      const merged = [...new Set([...(user.readAlertIds || []), ...ids])].slice(-250);
      setUser((prev) => (prev ? { ...prev, readAlertIds: merged } : prev));
      try {
        await apiUpdateProfile({ readAlertIds: merged });
      } catch {
        // Optimistic
      }
    },
    [user]
  );

  const handleOpenAlert = useCallback(
    (alert) => {
      markAlertsRead([alert.id]);
      if (alert.type === 'news' && alert.item) setSelectedArticle(alert.item);
      else if (alert.cveId) setSelectedCve(alert.cveId);
    },
    [markAlertsRead]
  );

  const toggleBookmark = useCallback((id) => {
    setBookmarks((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [id, ...prev]
    );
  }, []);

  const setModeWithUrl = useCallback((enabled) => {
    setDashboardMode(enabled);
    try {
      const url = new URL(window.location.href);
      if (enabled) url.searchParams.set('mode', 'dashboard');
      else url.searchParams.delete('mode');
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore
    }
  }, []);

  const handleLiveRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const next = await apiRefreshLiveTelemetry(data);
      if (next) setData(next);
    } catch {
      // Keep current data on transient error
    } finally {
      setRefreshing(false);
    }
  }, [data]);

  const handleNavigate = useCallback((id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  return (
    <>
      <AmbientCanvas />
      {dashboardMode ? (
        <DashboardMode
          t={t}
          lang={lang}
          theme={theme}
          data={data}
          user={user}
          refreshing={refreshing}
          onLiveRefresh={handleLiveRefresh}
          onSelectArticle={setSelectedArticle}
          onSelectCve={setSelectedCve}
          onExit={() => setModeWithUrl(false)}
        />
      ) : (
      <div className="app-shell">
        <Navbar
          t={t}
          lang={lang}
          theme={theme}
          user={user}
          personalAlerts={personalAlerts}
          unreadCount={unreadCount}
          onOpenAuth={() => setAuthOpen(true)}
          onOpenProfile={() => {
            setProfileTab('profile');
            setProfileOpen(true);
          }}
          onOpenStack={() => {
            setProfileTab('stack');
            setProfileOpen(true);
          }}
          onOpenAlert={handleOpenAlert}
          onMarkAllRead={() => markAlertsRead(personalAlerts.map((a) => a.id))}
          onToggleLang={() => setLang((l) => (l === 'es' ? 'en' : 'es'))}
          onToggleTheme={() => setTheme((th) => (th === 'dark' ? 'light' : 'dark'))}
          refreshing={refreshing}
          onRefresh={() => loadDashboard({ refresh: true })}
          onOpenSearch={() => setSearchOpen(true)}
          onEnterDashboard={() => setModeWithUrl(true)}
          onNavigate={handleNavigate}
        />

        <main>
          {error && (
            <div className="osu-container">
              <div className="error-banner">
                <span>
                  {t.footer.errorLoad} ({error})
                </span>
                <button
                  type="button"
                  className="btn-pill"
                  onClick={() => loadDashboard({ refresh: true })}
                >
                  {t.actions.retry}
                </button>
              </div>
            </div>
          )}

          <NewsSection
            t={t}
            lang={lang}
            news={data?.news || []}
            summary={data?.summary}
            loading={loading}
            user={user}
            personalAlertsCount={personalAlerts.length}
            bookmarks={bookmarks}
            onToggleBookmark={toggleBookmark}
            onSelectArticle={setSelectedArticle}
            onSelectCve={setSelectedCve}
            onOpenStack={() => {
              setProfileTab('stack');
              setProfileOpen(true);
            }}
          />

          <ThreatPulseSection
            t={t}
            lang={lang}
            theme={theme}
            ransomware={data?.ransomware}
            vulnerabilities={data?.vulnerabilities}
            onSelectCve={setSelectedCve}
          />

          <TechNewsSection
            t={t}
            lang={lang}
            techNews={data?.techNews || []}
            onSelectArticle={setSelectedArticle}
          />

          <PodcastsSection t={t} lang={lang} podcasts={data?.podcasts || []} />

          <ForumSection
            t={t}
            lang={lang}
            user={user}
            onRequireAuth={() => setAuthOpen(true)}
          />

          <VulnerabilitiesSection
            t={t}
            lang={lang}
            vulnerabilities={data?.vulnerabilities}
            onSelectCve={setSelectedCve}
          />
        </main>

        <Footer t={t} onNavigate={handleNavigate} />
      </div>
      )}

      <AnimatePresence>
        {selectedArticle && (
          <ArticleModal
            t={t}
            lang={lang}
            article={selectedArticle}
            user={user}
            isSaved={bookmarks.includes(selectedArticle.id)}
            onToggleBookmark={toggleBookmark}
            onSelectCve={setSelectedCve}
            onRequireAuth={() => {
              setSelectedArticle(null);
              setAuthOpen(true);
            }}
            onClose={() => setSelectedArticle(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedCve && (
          <CveModal
            t={t}
            lang={lang}
            cveId={selectedCve}
            kevRecent={data?.vulnerabilities?.kevRecent || []}
            onClose={() => setSelectedCve(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {searchOpen && (
          <SearchModal
            t={t}
            news={data?.news || []}
            techNews={data?.techNews || []}
            podcasts={data?.podcasts || []}
            vulnerabilities={data?.vulnerabilities}
            onSelectArticle={setSelectedArticle}
            onSelectCve={setSelectedCve}
            onClose={() => setSearchOpen(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {authOpen && <AuthModal t={t} onClose={() => setAuthOpen(false)} />}
      </AnimatePresence>

      <AnimatePresence>
        {profileOpen && user && (
          <ProfileModal
            t={t}
            lang={lang}
            user={user}
            initialTab={profileTab}
            onUpdated={(u) => setUser(u)}
            onLoggedOut={() => setUser(null)}
            onClose={() => setProfileOpen(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
