import React from 'react';

export function AmbientCanvas() {
  return (
    <div className="ambient" aria-hidden="true">
      <div className="ambient-blob b-cyan" />
      <div className="ambient-blob b-blue" />
      <div className="ambient-blob b-coral" />
      <div className="ambient-grain" />
    </div>
  );
}
