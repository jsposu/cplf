import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { LogOut, Plus, RotateCcw, Upload, X } from 'lucide-react';
import { STACK_GROUPS } from '../data/stackPresets.js';
import { UserAvatar } from './UserAvatar.jsx';
import { apiLogout, apiUpdateProfile } from '../utils/api.js';

export function ProfileModal({
  t,
  lang,
  user,
  initialTab = 'profile',
  onUpdated,
  onLoggedOut,
  onClose,
}) {
  const [tab, setTab] = useState(initialTab);
  const [name, setName] = useState(user?.name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [interests, setInterests] = useState(user?.interests || []);
  const [customTag, setCustomTag] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const fileRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const toggleInterest = (id) => {
    setInterests((prev) =>
      prev.some((p) => p.toLowerCase() === id.toLowerCase())
        ? prev.filter((p) => p.toLowerCase() !== id.toLowerCase())
        : [...prev, id]
    );
  };

  const addCustom = (e) => {
    e.preventDefault();
    const clean = customTag.trim().slice(0, 28);
    if (!clean) return;
    if (!interests.some((p) => p.toLowerCase() === clean.toLowerCase())) {
      setInterests((prev) => [...prev, clean]);
    }
    setCustomTag('');
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = 160;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const scale = Math.max(size / img.width, size / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
        setAvatarUrl(canvas.toDataURL('image/webp', 0.85));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    setSaving(true);
    setErr('');
    setMsg('');
    try {
      const updated = await apiUpdateProfile({ name, username, avatarUrl, bio, interests });
      onUpdated(updated);
      setMsg(t.profile.saved);
    } catch (error) {
      setErr(error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await apiLogout();
    onLoggedOut();
    onClose();
  };

  return (
    <motion.div
      className="modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.profile.title}
    >
      <motion.div
        className="modal-panel"
        style={{ width: 'min(620px, 100%)' }}
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <UserAvatar user={{ name, username, avatarUrl }} size={48} />
            <div>
              <h2 className="modal-title">{name || username}</h2>
              <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                @{username}
                {user?.githubLogin ? ` · GitHub: @${user.githubLogin}` : ''}
              </div>
            </div>
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label={t.actions.close}>
            <X size={18} />
          </button>
        </div>

        <div className="segmented" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'profile'}
            className={tab === 'profile' ? 'active' : ''}
            onClick={() => setTab('profile')}
          >
            {t.profile.tabProfile}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'stack'}
            className={tab === 'stack' ? 'active' : ''}
            onClick={() => setTab('stack')}
          >
            {t.profile.tabStack} ({interests.length})
          </button>
        </div>

        {tab === 'profile' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="score-duo">
              <label className="field-group">
                <span>{t.profile.nameLabel}</span>
                <input
                  type="text"
                  className="field-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label className="field-group">
                <span>{t.profile.usernameLabel}</span>
                <input
                  type="text"
                  className="field-input"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </label>
            </div>

            <label className="field-group">
              <span>{t.profile.avatarLabel}</span>
              <input
                type="text"
                className="field-input"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://..."
              />
            </label>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                style={{ display: 'none' }}
                onChange={handleFileUpload}
              />
              <button
                type="button"
                className="filter-pill"
                onClick={() => fileRef.current?.click()}
              >
                <Upload size={13} />
                {t.profile.uploadBtn}
              </button>
              {user?.githubAvatarUrl && (
                <button
                  type="button"
                  className="filter-pill"
                  onClick={() => {
                    setAvatarUrl(user.githubAvatarUrl);
                    if (user.githubName) setName(user.githubName);
                    if (user.githubLogin) setUsername(user.githubLogin);
                  }}
                >
                  <RotateCcw size={13} />
                  {t.profile.restoreGh}
                </button>
              )}
            </div>

            <label className="field-group">
              <span>{t.profile.bioLabel}</span>
              <textarea
                rows={2}
                className="field-input"
                style={{ resize: 'vertical', paddingTop: 9 }}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </label>
          </div>
        )}

        {tab === 'stack' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <p className="panel-sub" style={{ margin: 0 }}>{t.profile.stackSub}</p>

            {STACK_GROUPS.map((group) => (
              <div key={group.id}>
                <div className="search-group-label" style={{ marginBottom: 7 }}>
                  {lang === 'es' ? group.labelEs : group.labelEn}
                </div>
                <div className="pill-group">
                  {group.items.map((item) => {
                    const active = interests.some((p) => p.toLowerCase() === item.id.toLowerCase());
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`filter-pill ${active ? 'active' : ''}`}
                        onClick={() => toggleInterest(item.id)}
                      >
                        {item.id}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <form onSubmit={addCustom} style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                className="field-input"
                value={customTag}
                onChange={(e) => setCustomTag(e.target.value)}
                placeholder={t.profile.customPlaceholder}
              />
              <button type="submit" className="btn-pill">
                <Plus size={14} />
                {t.profile.addBtn}
              </button>
            </form>

            {interests.length > 0 && (
              <div className="news-chips">
                {interests.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className="filter-pill active"
                    onClick={() => toggleInterest(tag)}
                  >
                    {tag}
                    <X size={11} />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {err && <div className="error-banner" style={{ margin: 0, fontSize: 12.5 }}>{err}</div>}
        {msg && <div className="solution-callout" style={{ padding: '8px 12px', fontSize: 12.5 }}>{msg}</div>}

        <div className="modal-actions" style={{ justifyContent: 'space-between' }}>
          <button type="button" className="btn-pill" onClick={handleLogout}>
            <LogOut size={14} />
            {t.profile.logout}
          </button>
          <button type="button" className="btn-pill primary" onClick={handleSave} disabled={saving}>
            {saving ? t.profile.saving : t.profile.saveBtn}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
