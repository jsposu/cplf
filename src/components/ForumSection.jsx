import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowBigUp, MessageSquare, Plus, Send, X } from 'lucide-react';
import { UserAvatar } from './UserAvatar.jsx';
import { formatShortDate } from '../utils/format.js';
import {
  apiCreateThread,
  apiGetForum,
  apiReplyThread,
  apiUpvoteThread,
} from '../utils/api.js';

const CATS = ['all', 'alertas', 'hardware', 'linux', 'homelab', 'general'];

export function ForumSection({ t, lang, user, onRequireAuth }) {
  const [threads, setThreads] = useState([]);
  const [cat, setCat] = useState('all');
  const [composerOpen, setComposerOpen] = useState(false);
  const [activeThread, setActiveThread] = useState(null);

  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [newCat, setNewCat] = useState('homelab');
  const [newTags, setNewTags] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState('');

  const [replyText, setReplyText] = useState('');
  const [replyLoading, setReplyLoading] = useState(false);

  const loadThreads = useCallback(async () => {
    try {
      const list = await apiGetForum();
      setThreads(list);
    } catch {
      // Non-fatal
    }
  }, []);

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  const filtered = useMemo(() => {
    if (cat === 'all') return threads;
    return threads.filter((th) => th.category === cat);
  }, [threads, cat]);

  const openComposer = () => {
    if (!user) {
      onRequireAuth();
      return;
    }
    setErr('');
    setComposerOpen(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErr('');
    try {
      const tags = newTags
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 5);
      const created = await apiCreateThread(
        { title: newTitle, body: newBody, category: newCat, tags },
        user
      );
      setThreads((prev) => [created, ...prev]);
      setNewTitle('');
      setNewBody('');
      setNewTags('');
      setComposerOpen(false);
      setActiveThread(created);
    } catch (error) {
      setErr(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpvote = async (e, threadId) => {
    e.stopPropagation();
    if (!user) {
      onRequireAuth();
      return;
    }
    const upvotes = await apiUpvoteThread(threadId, user);
    if (!upvotes) return;
    setThreads((prev) =>
      prev.map((th) => (th.id === threadId ? { ...th, upvotes } : th))
    );
    if (activeThread?.id === threadId) {
      setActiveThread((prev) => (prev ? { ...prev, upvotes } : prev));
    }
  };

  const handleReply = async (e) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!activeThread || !replyText.trim()) return;
    setReplyLoading(true);
    try {
      const updated = await apiReplyThread(activeThread.id, replyText, user);
      setThreads((prev) => prev.map((th) => (th.id === updated.id ? updated : th)));
      setActiveThread(updated);
      setReplyText('');
    } finally {
      setReplyLoading(false);
    }
  };

  return (
    <section id="comunidad" className="section-band">
      <div className="osu-container">
        <div className="band-header">
          <div>
            <h2 className="band-title">
              <MessageSquare size={18} style={{ color: 'var(--accent-text)' }} />
              {t.forum.title}
            </h2>
            <p className="band-sub">{t.forum.sub}</p>
          </div>
          <button type="button" className="btn-pill primary" onClick={openComposer}>
            <Plus size={15} />
            {t.forum.newThread}
          </button>
        </div>

        <div className="news-toolbar">
          <div className="pill-group" role="tablist" aria-label="Forum categories">
            {CATS.map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={cat === key}
                className={`filter-pill ${cat === key ? 'active' : ''}`}
                onClick={() => setCat(key)}
              >
                {t.forum.cats[key]}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-card">{t.forum.empty}</div>
        ) : (
          <div className="forum-list">
            {filtered.map((th) => {
              const upvoted = user && th.upvotes?.includes(user.id);
              return (
                <article
                  key={th.id}
                  className="forum-card"
                  onClick={() => setActiveThread(th)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveThread(th);
                    }
                  }}
                >
                  <button
                    type="button"
                    className={`upvote-btn ${upvoted ? 'active' : ''}`}
                    onClick={(e) => handleUpvote(e, th.id)}
                    aria-label="Upvote"
                  >
                    <ArrowBigUp size={18} fill={upvoted ? 'currentColor' : 'none'} />
                    <span className="tabular">{th.upvotes?.length || 0}</span>
                  </button>

                  <div className="forum-card-body">
                    <div className="card-top-pills" style={{ marginBottom: 4 }}>
                      <span className="badge ciac">{t.forum.cats[th.category] || th.category}</span>
                      {th.tags?.map((tag) => (
                        <span key={tag} className="affected-pill" style={{ fontSize: 10.5 }}>
                          {tag}
                        </span>
                      ))}
                    </div>
                    <h3 className="forum-title">{th.title}</h3>
                    <p className="min-card-desc">{th.body}</p>
                    <div className="forum-meta">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <UserAvatar user={th.author} size={20} />
                        <strong>{th.author?.name}</strong>
                        <span style={{ color: 'var(--muted)' }}>@{th.author?.username}</span>
                      </span>
                      <span>
                        {formatShortDate(th.createdAt, lang)} · {th.replies?.length || 0}{' '}
                        {t.forum.replies}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Composer modal */}
      <AnimatePresence>
        {composerOpen && (
          <motion.div
            className="modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setComposerOpen(false)}
          >
            <motion.form
              onSubmit={handleCreate}
              className="modal-panel"
              style={{ width: 'min(560px, 100%)' }}
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-head">
                <h2 className="modal-title">{t.forum.newThread}</h2>
                <button
                  type="button"
                  className="modal-close"
                  onClick={() => setComposerOpen(false)}
                  aria-label={t.actions.close}
                >
                  <X size={18} />
                </button>
              </div>

              <label className="field-group">
                <span>{t.forum.titleLabel}</span>
                <input
                  type="text"
                  className="field-input"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  required
                />
              </label>

              <div className="score-duo">
                <label className="field-group">
                  <span>{t.forum.categoryLabel}</span>
                  <select
                    className="field-input"
                    value={newCat}
                    onChange={(e) => setNewCat(e.target.value)}
                  >
                    {CATS.filter((k) => k !== 'all').map((k) => (
                      <option key={k} value={k}>
                        {t.forum.cats[k]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="field-group">
                  <span>{t.forum.tagsLabel}</span>
                  <input
                    type="text"
                    className="field-input"
                    value={newTags}
                    onChange={(e) => setNewTags(e.target.value)}
                    placeholder="Ubiquiti, Nginx, Linux"
                  />
                </label>
              </div>

              <label className="field-group">
                <span>{t.forum.bodyLabel}</span>
                <textarea
                  rows={4}
                  className="field-input"
                  style={{ paddingTop: 9, resize: 'vertical' }}
                  value={newBody}
                  onChange={(e) => setNewBody(e.target.value)}
                  required
                />
              </label>

              {err && <div className="error-banner" style={{ margin: 0 }}>{err}</div>}

              <div className="modal-actions" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="btn-pill" onClick={() => setComposerOpen(false)}>
                  {t.actions.close}
                </button>
                <button type="submit" className="btn-pill primary" disabled={submitting}>
                  {submitting ? '…' : t.forum.publish}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Thread Detail modal */}
      <AnimatePresence>
        {activeThread && (
          <motion.div
            className="modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveThread(null)}
          >
            <motion.div
              className="modal-panel"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-head">
                <div>
                  <div className="card-top-pills" style={{ marginBottom: 6 }}>
                    <span className="badge ciac">
                      {t.forum.cats[activeThread.category] || activeThread.category}
                    </span>
                    {activeThread.tags?.map((tag) => (
                      <span key={tag} className="affected-pill" style={{ fontSize: 10.5 }}>
                        {tag}
                      </span>
                    ))}
                  </div>
                  <h2 className="modal-title">{activeThread.title}</h2>
                  <div className="forum-meta" style={{ marginTop: 6 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <UserAvatar user={activeThread.author} size={22} />
                      <strong>{activeThread.author?.name}</strong>
                      <span>@{activeThread.author?.username}</span>
                    </span>
                    <span>{formatShortDate(activeThread.createdAt, lang)}</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="modal-close"
                  onClick={() => setActiveThread(null)}
                  aria-label={t.actions.close}
                >
                  <X size={18} />
                </button>
              </div>

              <p className="modal-body-text" style={{ margin: 0 }}>{activeThread.body}</p>

              <div className="comments-section">
                <div className="search-group-label">
                  {t.forum.replies} ({activeThread.replies?.length || 0})
                </div>

                {activeThread.replies?.length > 0 && (
                  <div className="comment-list">
                    {activeThread.replies.map((r) => (
                      <div key={r.id} className="comment-item">
                        <UserAvatar user={r.author} size={26} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div className="comment-meta">
                            <strong>{r.author?.name}</strong>
                            <span>@{r.author?.username}</span>
                            <span>· {formatShortDate(r.createdAt, lang)}</span>
                          </div>
                          <p className="comment-text">{r.text}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {user ? (
                  <form onSubmit={handleReply} className="comment-form">
                    <input
                      type="text"
                      className="field-input"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder={t.forum.replyPlaceholder}
                    />
                    <button type="submit" className="btn-pill primary" disabled={replyLoading}>
                      <Send size={13} />
                      {t.forum.replyBtn}
                    </button>
                  </form>
                ) : (
                  <button type="button" className="btn-pill" onClick={onRequireAuth}>
                    {t.auth.signInToReply}
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
