import React from 'react';

const shimmerStyle = `
  .skel { position:relative;overflow:hidden;background:var(--bg-card);border-radius:var(--radius-lg); }
  .skel::after { content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,0.04),transparent);animation:shimmer 1.5s infinite; }
  @keyframes shimmer { 0%{transform:translateX(-100%)} 100%{transform:translateX(100%)} }
  [data-theme="light"] .skel::after { background:linear-gradient(90deg,transparent,rgba(0,0,0,0.04),transparent); }
`;

export function SkeletonCard({ height = 70 }) {
  return <div className="skel" style={{ height, marginBottom: 10 }} />;
}

export function SkeletonGrid({ count = 4 }) {
  return (
    <>
      <style>{shimmerStyle}</style>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        {[...Array(count)].map((_, i) => <div key={i} className="skel" style={{ height: 110 }} />)}
      </div>
    </>
  );
}

export function SkeletonList({ count = 4 }) {
  return (
    <>
      <style>{shimmerStyle}</style>
      {[...Array(count)].map((_, i) => <SkeletonCard key={i} />)}
    </>
  );
}

export function SkeletonPlan({ count = 3 }) {
  return (
    <>
      <style>{shimmerStyle}</style>
      <div className="skel" style={{ height: 56, marginBottom: 16 }} />
      <div className="skel" style={{ height: 52, marginBottom: 16 }} />
      {[...Array(count)].map((_, i) => <div key={i} className="skel" style={{ height: 72, marginBottom: 8 }} />)}
    </>
  );
}
