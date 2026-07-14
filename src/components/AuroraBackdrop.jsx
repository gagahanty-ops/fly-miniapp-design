import React from 'react';

const FULL_DARK = [
  {
    className:
      'pointer-events-none hidden dark:block absolute top-1/4 -left-48 w-[560px] h-[560px] rounded-full z-0',
    background:
      'radial-gradient(circle, rgba(109,85,255,0.7) 0%, rgba(109,85,255,0) 70%)',
    filter: 'blur(30px)',
  },
  {
    className:
      'pointer-events-none hidden dark:block absolute bottom-0 -right-32 w-[480px] h-[480px] rounded-full z-0',
    background:
      'radial-gradient(circle, rgba(166,147,255,0.6) 0%, rgba(166,147,255,0) 60%)',
    filter: 'blur(40px)',
  },
];

const FULL_LIGHT = [
  {
    className:
      'pointer-events-none dark:hidden absolute top-0 -left-32 w-[480px] h-[480px] rounded-full z-0',
    background:
      'radial-gradient(circle, rgba(140,110,255,0.12) 0%, rgba(140,110,255,0) 70%)',
    filter: 'blur(40px)',
  },
  {
    className:
      'pointer-events-none dark:hidden absolute top-1/3 -right-24 w-[360px] h-[360px] rounded-full z-0',
    background:
      'radial-gradient(circle, rgba(200,170,255,0.10) 0%, rgba(200,170,255,0) 65%)',
    filter: 'blur(50px)',
  },
];

const COMPACT_DARK = [
  {
    className: 'pointer-events-none hidden dark:block absolute inset-0',
    background:
      'radial-gradient(ellipse at 30% 12%, rgba(109,75,255,0.72) 0%, rgba(118,85,255,0.38) 38%, transparent 72%)',
    filter: 'blur(18px)',
  },
  {
    className: 'pointer-events-none hidden dark:block absolute inset-0',
    background:
      'radial-gradient(ellipse at 85% 88%, rgba(166,147,255,0.55) 0%, rgba(166,147,255,0) 58%)',
    filter: 'blur(22px)',
  },
];

const COMPACT_LIGHT = [
  {
    className: 'pointer-events-none dark:hidden absolute inset-0',
    background:
      'radial-gradient(ellipse at 42% 18%, rgba(120,88,255,0.42) 0%, rgba(130,96,255,0.24) 32%, transparent 68%)',
    filter: 'blur(14px)',
  },
  {
    className: 'pointer-events-none dark:hidden absolute inset-0',
    background:
      'radial-gradient(ellipse at 72% 82%, rgba(200,160,255,0.28) 0%, rgba(160,120,255,0.12) 42%, transparent 70%)',
    filter: 'blur(18px)',
  },
];

function AuroraLayers({ layers }) {
  return layers.map((layer) => (
    <div
      key={layer.className + layer.background.slice(0, 24)}
      aria-hidden
      className={layer.className}
      style={{ background: layer.background, filter: layer.filter }}
    />
  ));
}

/** Aurora gradient blobs — shared by Screen and desktop sidebar. */
export function AuroraBackdrop({ compact = false }) {
  const layers = compact ? (
    <>
      <AuroraLayers layers={COMPACT_DARK} />
      <AuroraLayers layers={COMPACT_LIGHT} />
    </>
  ) : (
    <>
      <AuroraLayers layers={FULL_DARK} />
      <AuroraLayers layers={FULL_LIGHT} />
    </>
  );

  return (
    <div className="fly-aurora-backdrop absolute inset-0 overflow-hidden pointer-events-none z-0" aria-hidden>
      {layers}
    </div>
  );
}

export default AuroraBackdrop;
