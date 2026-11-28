/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        slate:{50:'#faf9f4',100:'#f2f0e8',200:'#dedcd0',300:'#c4c2b7',400:'#a6a79c',500:'#686d64',600:'#575d54',700:'#3f473e',800:'#2c332e',900:'#1c231f',950:'#101611'},
        emerald:{50:'#eef2fe',100:'#dfe7ff',200:'#bcccfb',300:'#a8bcff',400:'#91aaff',500:'#6888ee',600:'#375acb',700:'#2946a5',800:'#22397e',900:'#192b59',950:'#111d3b'},
        teal:{50:'#eef2fe',100:'#dfe7ff',200:'#bcccfb',300:'#a8bcff',400:'#91aaff',500:'#6888ee',600:'#375acb',700:'#2946a5',800:'#22397e',900:'#192b59',950:'#111d3b'},
        primary: {
          50: '#f0fdf4',
          100: '#dcfce7',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
        },
      },
    },
  },
  plugins: [],
};
