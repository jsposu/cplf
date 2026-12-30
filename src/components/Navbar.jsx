import React, { useState } from 'react';
import { Bell, Github, Monitor, Moon, RefreshCw, Search, Sun } from 'lucide-react';
import { TuxLogo } from './TuxLogo.jsx';
import { UserAvatar } from './UserAvatar.jsx';
import { NotificationsMenu } from './NotificationsMenu.jsx';

export function Navbar({
  t,
  lang,
  theme,
  user,
  personalAlerts = [],
  unreadCount = 0,
  browserNotifsEnabled = false,
  notifPermission = 'default',
  soundEnabled = false,
  onToggleBrowserNotifs,
  onToggleSound,
  onTestNotification,
  onOpenAuth,
  onOpenProfile,
  onOpenStack,
  onOpenAlert,
  onMarkAllRead,
  onToggleTheme,
  onToggleLang,
  refreshing,
  onRefresh,
  onOpenSearch,
  onEnterDashboard,
  onNavigate,
}) {
  const [notifOpen, setNotifOpen] = useState(false);

  const handle = (e, id) => {
    e.preventDefault();
    onNavigate(id);
  };

  return (
    <header className="landing-nav">
      <nav className="landing-nav-left" aria-label="Main navigation">
        <a href="#noticias" className="nav-brand-mini" onClick={(e) => handle(e, 'noticias')}>
          <TuxLogo size={32} />
          <span>{t.brand}</span>
        </a>
        <a href="#noticias" className="landing-nav-link active" onClick={(e) => handle(e, 'noticias')}>
          {t.nav.cyber}
        </a>
        <a href="#mapa" className="landing-nav-link" onClick={(e) => handle(e, 'mapa')}>
          {t.nav.map}
        </a>
        <a href="#tech" className="landing-nav-link" onClick={(e) => handle(e, 'tech')}>
          {t.nav.tech}
        </a>
        <a href="#podcasts" className="landing-nav-link" onClick={(e) => handle(e, 'podcasts')}>
          {t.nav.podcasts}
        </a>
        <a href="#comunidad" className="landing-nav-link" onClick={(e) => handle(e, 'comunidad')}>
          {t.nav.forum}
        </a>
        <button
          type="button"
          className="landing-nav-locale"
          onClick={onToggleLang}
          aria-label="Toggle language"
        >
          <span aria-hidden="true">{t.nav.flag}</span>
          <span>{t.nav.locale}</span>
        </button>
      </nav>

      <div className="landing-nav-right">
        <button
          type="button"
          className="landing-nav-action"
          onClick={onEnterDashboard}
          title={t.dash.enterBtn}
          aria-label={t.dash.enterBtn}
        >
          <Monitor size={14} />
          <span className="nav-hide-sm">{t.dash.navLabel}</span>
        </button>

        <button
          type="button"
          className="landing-nav-action"
          onClick={onOpenSearch}
          aria-label={t.actions.search}
        >
          <Search size={13} />
          <span className="nav-hide-sm">{t.actions.search}</span>
        </button>

        {user ? (
          <>
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="notif-bell-btn"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label={t.notifs.title}
                title={t.notifs.title}
              >
                <Bell size={15} />
                {unreadCount > 0 && (
                  <span className="notif-badge tabular">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <NotificationsMenu
                  t={t}
                  lang={lang}
                  alerts={personalAlerts}
                  readIds={user.readAlertIds || []}
                  browserNotifsEnabled={browserNotifsEnabled}
                  notifPermission={notifPermission}
                  soundEnabled={soundEnabled}
                  onToggleBrowserNotifs={onToggleBrowserNotifs}
                  onToggleSound={onToggleSound}
                  onTestNotification={onTestNotification}
                  onOpenAlert={(alert) => {
                    setNotifOpen(false);
                    onOpenAlert(alert);
                  }}
                  onMarkAllRead={onMarkAllRead}
                  onEditStack={() => {
                    setNotifOpen(false);
                    onOpenStack();
                  }}
                  onClose={() => setNotifOpen(false)}
                />
              )}
            </div>

            <button
              type="button"
              className="profile-nav-btn"
              onClick={onOpenProfile}
              title={user.name}
            >
              <UserAvatar user={user} size={22} />
              <span className="nav-hide-sm">@{user.username}</span>
            </button>
          </>
        ) : (
          <button type="button" className="gh-login-btn" onClick={onOpenAuth}>
            <Github size={13} />
            <span>{t.auth.navBtn}</span>
          </button>
        )}

        <button
          type="button"
          className="landing-nav-action"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? t.actions.themeDark : t.actions.themeLight}
          title={theme === 'dark' ? t.actions.themeDark : t.actions.themeLight}
        >
          {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
        </button>
        <button
          type="button"
          className="landing-nav-action"
          onClick={onRefresh}
          disabled={refreshing}
          aria-label={refreshing ? t.actions.refreshing : t.actions.refresh}
          title={refreshing ? t.actions.refreshing : t.actions.refresh}
        >
          <RefreshCw size={13} className={refreshing ? 'spin' : ''} />
        </button>
      </div>
    </header>
  );
}
