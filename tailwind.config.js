/** @type {import('tailwindcss').Config} */
import typography from '@tailwindcss/typography';
import plugin from 'tailwindcss/plugin';

const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;
const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const scale = (name) =>
  Object.fromEntries(SHADES.map((shade) => [shade, token(`${name}-${shade}`)]));

export default {
  darkMode: 'class',
  // `sepia` is the name of a theme here. The filter of the same name would tint the whole app.
  corePlugins: { sepia: false },
  content: ['./index.html', './**/*.{ts,tsx}', '!./node_modules/**', '!./dist/**'],
  theme: {
    extend: {
      // Colors come from styles/tokens.css and are explained in DESIGN.md.
      colors: {
        page: token('page'),
        raised: token('raised'),
        field: token('field'),
        ink: token('ink'),
        soft: token('soft'),
        line: token('line'),
        edge: token('edge'),
        board: token('board'),
        link: token('link'),
        wall: { DEFAULT: token('wall'), line: token('wall-line') },
        'on-wall': { DEFAULT: token('on-wall'), soft: token('on-wall-soft') },
        label: { DEFAULT: token('label'), ink: token('label-ink') },
        stripe: token('stripe'),
        gray: scale('gray'),
        accent: scale('accent'),
        // Older parts of the app name the accent directly.
        cyan: scale('accent'),
        // Logo colors, see scripts/generate-brand-assets.mjs
        brand: {
          tile: '#0a4144',
          body: '#0e5a5e',
          bright: '#3db5ac',
          deep: '#238880',
          label: '#fff1cf',
          stripe: '#f0713c',
          ink: '#0b2e31',
          eye: '#fffbef',
          // Plastics of old computers, for cartridges.
          sand: '#e0d2a8',
          clay: '#b79e76',
          rust: '#c8502a',
        },
      },
      // 44 px to tap on, also for whoever picked small text.
      minHeight: { 11: 'max(2.75rem, 44px)' },
      minWidth: { 11: 'max(2.75rem, 44px)' },
      // White surfaces are cream in sepia; white text stays white.
      backgroundColor: { white: token('paper') },
      fontFamily: {
        sans: ['"Archive Text"', '"Archive Text Fallback"', 'system-ui', 'sans-serif'],
        title: ['"Archive Title"', '"Archive Text Fallback"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        object: '0 2px 0 rgb(var(--shade) / 0.35)',
        dialog: '0 24px 48px -12px rgb(var(--shade) / 0.45)',
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out forwards',
        'page-fade-in': 'pageFadeIn 0.4s ease-out forwards',
        'fade-in-left': 'fadeInLeft 0.4s ease-out forwards',
        'slide-up': 'slideUp 0.3s ease-out forwards',
        shimmer: 'shimmer 1.5s infinite',
      },
      keyframes: {
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        pageFadeIn: {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        fadeInLeft: {
          from: { opacity: '0', transform: 'translateX(-30px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(20px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [
    typography,
    // The denser layout from the settings.
    plugin(({ addVariant }) => addVariant('compact', 'html.compact &')),
  ],
};
