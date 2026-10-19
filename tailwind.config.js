/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#070c18', // Deepest background
          900: '#0c1527', // Surface / Card base
          850: '#101d35', // Elevated surface / dropdown / hover
          800: '#172540', // Subtle primary border
          750: '#1f3052', // Interactive border / hover border
          700: '#283c66', // Subtle divider
          600: '#385285', // Muted borders / outlines
        },
        teal: {
          50: '#f0fdfa',
          100: '#ccfbf1',
          200: '#99f6e4',
          300: '#5eead4',
          400: '#2dd4bf',
          500: '#14b8a6',
          600: '#0d9488', // Primary brand action
          700: '#0f766e', // Active state
          800: '#115e59',
          900: '#134e4a',
          950: '#042f2e',
        },
        cream: {
          50: '#faf9f6',
          100: '#f5f3ee',
          200: '#e8e5dc',
          300: '#d7d2c4',
        }
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'sans-serif'
        ],
        mono: [
          'JetBrains Mono',
          'Fira Code',
          'monospace'
        ]
      },
      boxShadow: {
        'subtle': '0 1px 2px 0 rgba(0, 0, 0, 0.25)',
        'elevated': '0 4px 6px -1px rgba(0, 0, 0, 0.3), 0 2px 4px -2px rgba(0, 0, 0, 0.2)',
      }
    },
  },
  plugins: [],
}
