import React, { useEffect, useState } from 'react';
import { cn } from '../../lib/cn';

const sizes = {
  xs: 'w-[25px] h-[25px] text-[10px]',
  sm: 'w-8 h-8 text-[12px]',
  md: 'w-10 h-10 text-[14px]',
  lg: 'w-14 h-14 text-[18px]',
};

function initials(name) {
  return (name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0].toUpperCase())
    .join('');
}

export function Avatar({ name = '', src, size = 'md', className }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const showImg = src && !failed;
  return (
    <div
      aria-label={name}
      className={cn(
        'shrink-0 rounded-full grid place-items-center font-semibold text-white overflow-hidden',
        'bg-gradient-to-br from-violet to-violet-soft',
        sizes[size],
        className
      )}
    >
      {showImg ? (
        <img
          src={src}
          alt=""
          className="w-full h-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="leading-none tracking-tight">{initials(name)}</span>
      )}
    </div>
  );
}
