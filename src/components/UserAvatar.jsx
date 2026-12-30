import React, { useState } from 'react';

export function UserAvatar({ user, size = 28 }) {
  const [failed, setFailed] = useState(false);
  const src = user?.avatarUrl || '';
  const initial = String(user?.name || user?.username || 'U').trim().charAt(0).toUpperCase();

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={user?.name || user?.username || 'avatar'}
        width={size}
        height={size}
        className="user-avatar"
        style={{ width: size, height: size }}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <span
      className="user-avatar user-avatar-fallback"
      style={{ width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.44)) }}
      aria-hidden="true"
    >
      {initial}
    </span>
  );
}
