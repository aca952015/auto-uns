import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#635BFF',
          pressed: '#4B45CC',
          deep: '#3D38A6',
        },
        'brand-navy': {
          DEFAULT: '#0B0E2F',
          deep: '#07091F',
          mid: '#111640',
        },
        'link-blue': {
          DEFAULT: '#2EAADC',
          pressed: '#2589B0',
        },
        'brand-pink': {
          DEFAULT: '#FF4F8B',
          deep: '#E03A73',
        },
        'brand-orange': {
          DEFAULT: '#FF9F43',
          deep: '#E0852E',
        },
        'brand-purple': {
          DEFAULT: '#A259FF',
          300: '#D4B8FF',
          800: '#5B21B6',
        },
        'brand-teal': '#26D0CE',
        'brand-green': '#2ECC71',
        'brand-yellow': '#F1C40F',
        'brand-brown': '#8D6E63',
        canvas: '#FFFFFF',
        surface: {
          DEFAULT: '#F7F6F3',
          soft: '#F1F1EF',
        },
        hairline: {
          DEFAULT: '#E3E2E0',
          soft: '#EBEBEA',
          strong: '#D1D1D0',
        },
        ink: {
          deep: '#000000',
          DEFAULT: '#37352F',
        },
        charcoal: '#37352F',
        slate: '#6B6B6B',
        steel: '#9B9B9B',
        stone: '#B4B4B4',
        muted: '#C4C4C4',
        'on-dark': {
          DEFAULT: '#FFFFFF',
          muted: 'rgba(255,255,255,0.6)',
        },
        semantic: {
          success: '#2ECC71',
          warning: '#FF9F43',
          error: '#E74C3C',
        },
        'card-tint': {
          peach: '#FFF5F0',
          rose: '#FFF0F3',
          mint: '#F0FFF4',
          lavender: '#F3F0FF',
          sky: '#F0F8FF',
          yellow: '#FFFBE6',
          'yellow-bold': '#FFE566',
          cream: '#FFFDF5',
          gray: '#F7F7F5',
        },
      },
      borderRadius: {
        xs: '4px',
        sm: '6px',
        md: '8px',
        lg: '12px',
        xl: '16px',
        xxl: '20px',
        xxxl: '24px',
      },
      boxShadow: {
        subtle: 'rgba(15, 15, 15, 0.04) 0px 1px 2px 0px',
        card: 'rgba(15, 15, 15, 0.08) 0px 4px 12px 0px',
        mockup: 'rgba(15, 15, 15, 0.20) 0px 24px 48px -8px',
        modal: 'rgba(15, 15, 15, 0.16) 0px 16px 48px -8px',
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'system-ui', 'Segoe UI', 'Helvetica', 'sans-serif'],
      },
      fontSize: {
        'hero-display': ['80px', { lineHeight: '1.05', letterSpacing: '-2px', fontWeight: '600' }],
        'display-lg': ['56px', { lineHeight: '1.10', letterSpacing: '-1px', fontWeight: '600' }],
        'heading-1': ['48px', { lineHeight: '1.15', letterSpacing: '-0.5px', fontWeight: '600' }],
        'heading-2': ['36px', { lineHeight: '1.20', letterSpacing: '-0.5px', fontWeight: '600' }],
        'heading-3': ['28px', { lineHeight: '1.25', fontWeight: '600' }],
        'heading-4': ['22px', { lineHeight: '1.30', fontWeight: '600' }],
        'heading-5': ['18px', { lineHeight: '1.40', fontWeight: '600' }],
        subtitle: ['18px', { lineHeight: '1.50', fontWeight: '400' }],
        'body-md': ['16px', { lineHeight: '1.55', fontWeight: '400' }],
        'body-md-medium': ['16px', { lineHeight: '1.55', fontWeight: '500' }],
        'body-sm': ['14px', { lineHeight: '1.50', fontWeight: '400' }],
        'body-sm-medium': ['14px', { lineHeight: '1.50', fontWeight: '500' }],
        'caption-bold': ['13px', { lineHeight: '1.40', fontWeight: '600' }],
        'button-md': ['14px', { lineHeight: '1.30', fontWeight: '500' }],
      },
      spacing: {
        'xxs': '4px',
        'xs': '8px',
        'sm': '12px',
        'md': '16px',
        'lg': '24px',
        'xl': '32px',
        'xxl': '48px',
        'section': '64px',
        'section-lg': '96px',
        'hero': '120px',
      },
      maxWidth: {
        'container': '1280px',
      },
    },
  },
  plugins: [],
};

export default config;
