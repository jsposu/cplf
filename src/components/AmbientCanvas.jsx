import React from 'react';

export function AmbientCanvas() {
  return (
    <div className="ambient" aria-hidden="true">
      <div className="ambient-beam" />
      <div className="ambient-blob b-cobalt-top" />
      <div className="ambient-blob b-cobalt-low" />
      <div className="ambient-grain" />
    </div>
  );
}
