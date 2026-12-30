import React, { useEffect, useRef } from 'react';

export function AmbientCanvas() {
  const topGlowRef = useRef(null);

  useEffect(() => {
    const update = () => {
      if (!topGlowRef.current) return;
      const op = Math.max(0, 1 - window.scrollY / 160);
      topGlowRef.current.style.opacity = String(op);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  return (
    <div className="ambient" aria-hidden="true">
      <div ref={topGlowRef} className="ambient-top-glow">
        <div className="ambient-top-radial" />
        <div className="ambient-beam" />
        <div className="ambient-blob b-cobalt-top" />
      </div>
      <div className="ambient-grain" />
    </div>
  );
}
