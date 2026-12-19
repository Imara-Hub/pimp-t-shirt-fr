import { createSystem, defaultConfig, defineConfig } from '@chakra-ui/react';

/** Brand colours: blue for buttons, focus rings and the logo, on white, or on near-black in dark mode. */
const config = defineConfig({
  globalCss: {
    html: { colorPalette: 'brand' },
  },
  theme: {
    tokens: {
      fonts: {
        heading: { value: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' },
        body: { value: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' },
      },
      colors: {
        brand: {
          50: { value: '#eff6ff' },
          100: { value: '#dbeafe' },
          200: { value: '#bfdbfe' },
          300: { value: '#93c5fd' },
          400: { value: '#60a5fa' },
          500: { value: '#3b82f6' },
          600: { value: '#2563eb' },
          700: { value: '#1d4ed8' },
          800: { value: '#1e40af' },
          900: { value: '#1e3a8a' },
          950: { value: '#172554' },
        },
        ink: {
          800: { value: '#16181d' },
          900: { value: '#0a0b0d' },
        },
      },
    },
    semanticTokens: {
      // Chakra's components take their corners from l1 (small parts), l2 (inputs, buttons) and l3 (cards).
      radii: {
        l1: { value: '{radii.sm}' },
        l2: { value: '{radii.lg}' },
        l3: { value: '{radii.xl}' },
      },
      colors: {
        /** The page behind the cards: light grey, or darker than the cards in dark mode. */
        canvas: { value: { _light: '#f3f4f8', _dark: '#050507' } },
        /**
         * One colour a payment method, in the chart palette's fixed order: its light steps, and the steps chosen
         * for a dark surface. Both checked for colour-blind readers.
         */
        payment: {
          cash: { value: { _light: '#257de0', _dark: '#338ced' } },
          mpesa: { value: { _light: '#f47230', _dark: '#e76624' } },
          mixx: { value: { _light: '#00b894', _dark: '#00a888' } },
          airtel: { value: { _light: '#f2a600', _dark: '#d28e05' } },
          halopesa: { value: { _light: '#ee7fac', _dark: '#e24d8b' } },
          bank: { value: { _light: '#008a17', _dark: '#0aac23' } },
        },
        brand: {
          solid: { value: '{colors.brand.600}' },
          contrast: { value: 'white' },
          fg: { value: { _light: '{colors.brand.700}', _dark: '{colors.brand.300}' } },
          muted: { value: { _light: '{colors.brand.100}', _dark: '{colors.brand.900}' } },
          subtle: { value: { _light: '{colors.brand.50}', _dark: '{colors.brand.950}' } },
          emphasized: { value: { _light: '{colors.brand.200}', _dark: '{colors.brand.800}' } },
          focusRing: { value: '{colors.brand.600}' },
        },
      },
    },
  },
});

export const system = createSystem(defaultConfig, config);
