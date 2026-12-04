/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  presets: [require('nativewind/preset')],
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        app: require('./src/shared/theme/palette'),
      },
      fontFamily: {
        sans: ['Inter-Regular', 'System', 'sans-serif'],
        inter: ['Inter-Regular', 'sans-serif'],
        'inter-medium': ['Inter-Medium', 'sans-serif'],
        'inter-semibold': ['Inter-SemiBold', 'sans-serif'],
        'inter-bold': ['Inter-Bold', 'sans-serif'],
        'inter-extrabold': ['Inter-ExtraBold', 'sans-serif'],
        'inter-black': ['Inter-Black', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
