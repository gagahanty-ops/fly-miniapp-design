/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        violet: {
          DEFAULT: 'rgb(var(--fly-violet-rgb) / <alpha-value>)',
          deep: 'rgb(var(--fly-violet-deep-rgb) / <alpha-value>)',
          soft: 'rgb(var(--fly-violet-soft-rgb) / <alpha-value>)',
          glow: 'rgb(var(--fly-violet-glow-rgb) / <alpha-value>)',
        },
        primary: {
          DEFAULT: 'rgb(var(--fly-violet-rgb) / <alpha-value>)',
          2: 'rgb(var(--fly-violet-soft-rgb) / <alpha-value>)',
          3: 'rgb(var(--fly-violet-deep-rgb) / <alpha-value>)',
        },
        lavender: {
          mist: 'var(--fly-lavender-mist)',
          tint: 'var(--fly-lavender-tint)',
        },
        bg: {
          DEFAULT: 'rgb(var(--fly-bg-rgb) / <alpha-value>)',
          alt: 'rgb(var(--fly-bg-alt-rgb) / <alpha-value>)',
          card: 'rgb(var(--fly-bg-card-rgb) / <alpha-value>)',
          elev: 'rgb(var(--fly-bg-elev-rgb) / <alpha-value>)',
        },
        ink: {
          DEFAULT: 'rgb(var(--fly-ink-rgb) / <alpha-value>)',
          muted: 'var(--fly-ink-muted)',
          soft: 'var(--fly-ink-soft)',
        },
        line: {
          divider: 'var(--fly-divider)',
          card: 'var(--fly-border-card)',
        },
        success: 'rgb(var(--fly-success-rgb) / <alpha-value>)',
        warning: 'rgb(var(--fly-warning-rgb) / <alpha-value>)',
        error: 'rgb(var(--fly-error-rgb) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      fontSize: {
        hero: ['32px', { lineHeight: '1.1', letterSpacing: '-0.02em', fontWeight: '700' }],
        h1: ['28px', { lineHeight: '1.1', letterSpacing: '-0.02em', fontWeight: '700' }],
        h2: ['24px', { lineHeight: '1.15', letterSpacing: '-0.02em', fontWeight: '700' }],
        h3: ['18px', { lineHeight: '1.2', letterSpacing: '-0.01em', fontWeight: '600' }],
        body: ['15px', { lineHeight: '1.45', fontWeight: '400' }],
        'body-strong': ['15px', { lineHeight: '1.45', fontWeight: '500' }],
        caption: ['13px', { lineHeight: '1.4', fontWeight: '400' }],
        micro: ['11px', { lineHeight: '1.3', letterSpacing: '0.02em', fontWeight: '500' }],
        metric: ['44px', { lineHeight: '1.0', letterSpacing: '-0.03em', fontWeight: '700' }],
      },
      borderRadius: {
        sm: '10px',
        md: '16px',
        lg: '20px',
        xl: '24px',
        '2xl': '32px',
      },
      boxShadow: {
        'fly-sm': '0 2px 8px rgba(109, 85, 255, 0.08)',
        'fly-md': '0 8px 24px rgba(109, 85, 255, 0.10)',
        'fly-lg': '0 16px 48px rgba(109, 85, 255, 0.16)',
        'fly-glass': '0 24px 64px rgba(109, 85, 255, 0.22)',
        'card': 'var(--fly-shadow-card)',
        'card-lg': 'var(--fly-shadow-card-lg)',
        'aurora': 'var(--fly-shadow-aurora)',
        'aurora-soft': 'var(--fly-shadow-aurora-soft)',
      },
      backgroundImage: {
        'aurora-violet': 'var(--fly-aurora-violet)',
        'aurora-hero': 'var(--fly-aurora-hero)',
        'aurora-soft': 'var(--fly-aurora-soft)',
      },
      transitionTimingFunction: {
        fly: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      transitionDuration: {
        fast: '150ms',
        base: '220ms',
        slow: '320ms',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.4s linear infinite',
        float: 'float 4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
