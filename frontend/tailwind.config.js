export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'deep-navy': '#101D3A',
        'royal-blue': '#2563EB',
        'civic-teal': '#0D9488',
        'civic-cyan': '#06B6D4',
        'auth-surface': '#F4F7FC',
        'light-primary': '#001F34',
        'light-primary-container': '#12354E',
        'light-on-primary-container': '#DCE9F5',
        'light-secondary': '#006A61',
        'light-secondary-container': '#CCFBF1',
        'light-on-secondary-container': '#004D46',
        'light-on-surface': '#1A1C1E',
        'light-on-surface-variant': '#42474D',
        'light-outline-variant': '#C2C7CD',
      },
      fontFamily: {
        display: ['"Mulish"', 'sans-serif'],
        headline: ['"Mulish"', 'sans-serif'],
        body: ['"Source Sans 3"', 'system-ui', 'sans-serif'],
        label: ['"Source Sans 3"', 'system-ui', 'sans-serif'],
        mono: ['"Source Code Pro"', 'monospace'],
      },
    },
  },
  plugins: [],
}
