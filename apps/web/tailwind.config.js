/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,ts,jsx,tsx}', './components/**/*.{js,ts,jsx,tsx}'],
  theme: {
    screens: {
      sm: '767px',
      md: '1024px',
      lg: '1140px',
    },
    extend: {
      colors: {
        // CAD-blueprint design system: near-black blueprint background, raised card surface,
        // the original brand green, plus cyan (technical/section labels) and amber (dimension
        // annotations) borrowed from CAD-software conventions (datum planes, measurement callouts).
        background: '#0a0d10',
        card: '#11161b',
        foreground: '#F3F5F6',
        secondary: '#4C4C4C',
        accent: '#54CA84',
        cyan: '#4DD0E1',
        amber: '#FFB04D',
        neutral: '#8A9499',
      },
      fontFamily: {
        sans: ['var(--font-heading)', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace'],
      },
      maxWidth: {
        container: '1800px',
      },
      borderRadius: {
        image: '4px',
        button: '4px',
      },
      boxShadow: {
        'accent-glow': 'inset -2px 0px 30px -6px rgba(84, 202, 132, 0.5)',
        card: '0 20px 50px -20px rgba(0, 0, 0, 0.7)',
      },
    },
  },
  plugins: [require('@tailwindcss/typography')],
};
