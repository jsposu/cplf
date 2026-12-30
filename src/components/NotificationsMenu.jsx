import React, { useEffect, useRef } from 'react';
import { Bell, BellRing, CheckCircle2, Settings2 } from 'lucide-react';
import { formatShortDate } from '../utils/format.js';

export function NotificationsMenu({
  t,
  lang,
  alerts = [],
  readIds = [],
  browserNotifsEnabled = false,
  notifPermission = 'default',
  soundEnabled = false,
  onToggleBrowserNotifs,
  onToggleSound,
  onTestNotification,
  onOpenAlert,
  onMarkAllRead,
  onEditStack,
  onClose,
}) {
  const ref = useRef(null);

  useEffect(() => {
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onClose();
    };
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', onDoc);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const readSet = new Set(readIds);
  const unreadCount = alerts.filter((a) => !readSet.has(a.id)).length;

  return (
    <div className="notif-popover" ref={ref} role="region" aria-label={t.notifs.title}>
      <div className="notif-head">
        <strong>
          <Bell size={14} style={{ display: 'inline', marginRight: 6, verticalAlign: -2 }} />
          {t.notifs.title} {unreadCount > 0 ? `(${unreadCount})` : ''}
        </strong>
        <div style={{ display: 'flex', gap: 6 }}>
          {unreadCount > 0 && (
            <button type="button" className="notif-link-btn" onClick={onMarkAllRead}>
              {t.notifs.markRead}
            </button>
          )}
          <button type="button" className="notif-link-btn" onClick={onEditStack}>
            <Settings2 size={12} />
            {t.notifs.editStack}
          </button>
        </div>
      </div>

      <div className="notif-controls">
        <label className="notif-ctrl-row">
          <span>{t.liveNotif.browserToggle}</span>
          <input
            type="checkbox"
            checked={browserNotifsEnabled && notifPermission === 'granted'}
            disabled={notifPermission === 'unsupported'}
            onChange={onToggleBrowserNotifs}
          />
        </label>
        {notifPermission === 'denied' && (
          <span className="notif-ctrl-hint">{t.liveNotif.deniedHint}</span>
        )}
        {notifPermission === 'unsupported' && (
          <span className="notif-ctrl-hint">{t.liveNotif.unsupportedHint}</span>
        )}
        <label className="notif-ctrl-row">
          <span>{t.liveNotif.soundToggle}</span>
          <input
            type="checkbox"
            checked={soundEnabled}
            onChange={onToggleSound}
          />
        </label>
        <button
          type="button"
          className="btn-pill"
          style={{ width: '100%', padding: '6px 12px', fontSize: 11.5 }}
          onClick={onTestNotification}
        >
          <BellRing size={12} />
          {t.liveNotif.testBtn}
        </button>
      </div>

      {alerts.length === 0 ? (
        <div className="notif-empty">
          <p>{t.notifs.empty}</p>
          <button type="button" className="btn-pill primary" onClick={onEditStack}>
            {t.notifs.editStack}
          </button>
        </div>
      ) : (
        <div className="notif-list">
          {alerts.slice(0, 12).map((alert) => {
            const isUnread = !readSet.has(alert.id);
            return (
              <button
                key={alert.id}
                type="button"
                className={`notif-item ${isUnread ? 'unread' : ''}`}
                onClick={() => onOpenAlert(alert)}
              >
                <div className="card-top-row">
                  <div className="card-top-pills">
                    <span className={`sev-pill ${alert.severity}`}>
                      {t.news.severity[alert.severity] || alert.severity}
                    </span>
                    {alert.matchedInterests.slice(0, 2).map((m) => (
                      <span key={m} className="affected-pill" style={{ fontSize: 10 }}>
                        {m}
                      </span>
                    ))}
                    {alert.hasSolution && (
                      <span className="solution-pill" style={{ fontSize: 10 }}>
                        <CheckCircle2 size={10} />
                      </span>
                    )}
                  </div>
                  <span className="date-chip" style={{ fontSize: 10 }}>
                    {formatShortDate(alert.date, lang)}
                  </span>
                </div>
                <strong style={{ fontSize: 13 }}>{alert.title}</strong>
                {alert.subtitle && (
                  <span className="notif-sub">{alert.subtitle}</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
