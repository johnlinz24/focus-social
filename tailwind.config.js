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
        sans: ['PublicSans_400Regular'],
        'sans-medium': ['PublicSans_500Medium'],
        'sans-semibold': ['PublicSans_600SemiBold'],
        'sans-bold': ['PublicSans_700Bold'],
        'sans-extrabold': ['PublicSans_800ExtraBold'],
        hand: ['Kalam_400Regular'],
        // Older names still used by shared building blocks.
        inter: ['PublicSans_400Regular'],
        'inter-medium': ['PublicSans_500Medium'],
        'inter-semibold': ['PublicSans_600SemiBold'],
        'inter-bold': ['PublicSans_700Bold'],
        'inter-extrabold': ['PublicSans_800ExtraBold'],
        'inter-black': ['PublicSans_800ExtraBold'],
      },
    },
  },
  plugins: [],
};
