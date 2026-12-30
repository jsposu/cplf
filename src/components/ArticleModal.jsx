import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Bookmark, CheckCircle2, ExternalLink, MessageSquare, Send, Trash2, X } from 'lucide-react';
import { formatShortDate } from '../utils/format.js';
import { UserAvatar } from './UserAvatar.jsx';
import { apiDeleteComment, apiGetComments, apiPostComment } from '../utils/api.js';

export function ArticleModal({
  t,
  lang,
  article,
  user,
  isSaved,
  onToggleBookmark,
  onSelectCve,
  onRequireAuth,
  onClose,
}) {
  const [imgError, setImgError] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    setImgError(false);
    setCommentText('');
    if (!article?.id) return;
    let cancelled = false;
    apiGetComments(article.id)
      .then((list) => {
        if (!cancelled) setComments(list);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [article?.id]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!article) return null;
  const isCiac = article.sourceGroup === 'ciac';
  const sev = article.severity;

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth?.();
      return;
    }
    if (!commentText.trim()) return;
    setPosting(true);
    try {
      const created = await apiPostComment(article.id, commentText, user);
      if (created) {
        setComments((prev) => [...prev, created]);
        setCommentText('');
      }
    } finally {
      setPosting(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    const ok = await apiDeleteComment(article.id, commentId);
    if (ok) setComments((prev) => prev.filter((c) => c.id !== commentId));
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
      aria-label={article.shortTitle || article.title}
    >
      <motion.div
        className="modal-panel"
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <div className="news-badges">
              {sev && sev !== 'info' && (
                <span className={`sev-pill ${sev}`}>
                  {t.news.severity[sev] || sev}
                </span>
              )}
              <span className="badge neutral">{article.sourceName}</span>
              <span className="badge neutral">{formatShortDate(article.publishedAt, lang)}</span>
              {article.countries?.map((c) => (
                <span key={c.code} className="badge neutral">
                  {c.flag} {c.name}
                </span>
              ))}
            </div>
            <h2 className="modal-title">{article.shortTitle || article.title}</h2>
            {article.shortTitle && article.title && article.shortTitle !== article.title && (
              <div style={{ fontSize: 13, color: 'var(--muted)' }}>{article.title}</div>
            )}
          </div>

          <button type="button" className="modal-close" onClick={onClose} aria-label={t.actions.close}>
            <X size={18} />
          </button>
        </div>

        {article.solution && (
          <div className="solution-callout">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <CheckCircle2 size={15} style={{ color: 'var(--ok)' }} />
              <strong>{t.news.solutionTitle}</strong>
            </div>
            {article.solution}
          </div>
        )}

        {article.affected?.length > 0 && (
          <div className="news-chips">
            <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--muted)' }}>
              {t.news.affectedLabel}:
            </span>
            {article.affected.map((prod) => (
              <span key={prod} className="affected-pill">{prod}</span>
            ))}
          </div>
        )}

        {article.imageUrl && !imgError && (
          <img
            src={article.imageUrl}
            alt=""
            className="modal-image"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
          />
        )}

        <div className="modal-body-text">{article.body || article.summary}</div>

        {article.cves?.length > 0 && (
          <div className="news-chips">
            {article.cves.map((cve) => (
              <button
                key={cve}
                type="button"
                className="cve-chip"
                onClick={() => {
                  onClose();
                  onSelectCve(cve);
                }}
              >
                {cve}
              </button>
            ))}
          </div>
        )}

        <div className="modal-actions">
          <a href={article.url} target="_blank" rel="noopener noreferrer" className="btn-pill primary">
            <ExternalLink size={14} />
            {isCiac ? t.actions.openTelegram : t.actions.openExternal}
          </a>

          {article.externalUrl && article.externalUrl !== article.url && (
            <a href={article.externalUrl} target="_blank" rel="noopener noreferrer" className="btn-pill">
              <ExternalLink size={14} />
              {t.actions.openSource}
            </a>
          )}

          {onToggleBookmark && (
            <button type="button" className="btn-pill" onClick={() => onToggleBookmark(article.id)}>
              <Bookmark size={14} fill={isSaved ? 'currentColor' : 'none'} />
              {isSaved ? t.actions.saved : t.actions.save}
            </button>
          )}
        </div>

        {/* Comments */}
        <div className="comments-section">
          <div className="search-group-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <MessageSquare size={12} />
            {t.comments.title} ({comments.length})
          </div>

          {comments.length > 0 && (
            <div className="comment-list">
              {comments.map((c) => (
                <div key={c.id} className="comment-item">
                  <UserAvatar user={c.author} size={26} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="comment-meta">
                      <strong>{c.author?.name}</strong>
                      <span>@{c.author?.username}</span>
                      <span>· {formatShortDate(c.createdAt, lang)}</span>
                      {user && user.id === c.author?.id && (
                        <button
                          type="button"
                          className="osu-bookmark-btn"
                          style={{ marginLeft: 'auto' }}
                          onClick={() => handleDeleteComment(c.id)}
                          aria-label="Delete comment"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                    <p className="comment-text">{c.text}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {user ? (
            <form onSubmit={handlePostComment} className="comment-form">
              <input
                type="text"
                className="field-input"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={t.comments.placeholder}
              />
              <button type="submit" className="btn-pill primary" disabled={posting}>
                <Send size={13} />
                {t.comments.postBtn}
              </button>
            </form>
          ) : (
            <button type="button" className="btn-pill" onClick={onRequireAuth}>
              {t.auth.signInToComment}
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
