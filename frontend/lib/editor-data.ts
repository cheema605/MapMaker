export type PosterStyle = {
  id: string
  name: string
  src: string
  swatch: string
  /** caption/background panel color */
  panel: string
  /** text color on the caption panel */
  text: string
  muted: string
  basemapTheme: string
}

export type MapTheme = {
  id: string
  label: string
  desc?: string
  group?: string
  tileUrl: string
  isDark: boolean
  swatchColors: string[]
  enabled: boolean
  config?: Record<string, any>
}

export const posterStyles: PosterStyle[] = [
  {
    id: 'cream',
    name: 'Cream Terracotta',
    src: '/posters/poster-cream.png',
    swatch: 'oklch(0.58 0.15 42)',
    panel: 'oklch(0.96 0.02 70)',
    text: 'oklch(0.25 0.03 50)',
    muted: 'oklch(0.5 0.05 45)',
    basemapTheme: 'positron_nl',
  },
  {
    id: 'navy',
    name: 'Midnight Navy',
    src: '/posters/poster-navy.png',
    swatch: 'oklch(0.35 0.09 250)',
    panel: 'oklch(0.28 0.07 250)',
    text: 'oklch(0.97 0.01 250)',
    muted: 'oklch(0.75 0.04 250)',
    basemapTheme: 'dark_gray',
  },
  {
    id: 'sage',
    name: 'Sage Garden',
    src: '/posters/poster-sage.png',
    swatch: 'oklch(0.6 0.07 150)',
    panel: 'oklch(0.93 0.03 150)',
    text: 'oklch(0.3 0.05 150)',
    muted: 'oklch(0.5 0.05 150)',
    basemapTheme: 'alidade_smooth',
  },
  {
    id: 'mono',
    name: 'Mono Black',
    src: '/posters/poster-mono.png',
    swatch: 'oklch(0.2 0 0)',
    panel: 'oklch(0.16 0 0)',
    text: 'oklch(0.98 0 0)',
    muted: 'oklch(0.7 0 0)',
    basemapTheme: 'dark_matter_nl',
  },
]

export type Orientation = 'portrait' | 'square' | 'landscape'

export const orientations: { id: Orientation; name: string; ratio: string }[] = [
  { id: 'portrait', name: 'Portrait', ratio: '4 / 5' },
  { id: 'square', name: 'Square', ratio: '1 / 1' },
  { id: 'landscape', name: 'Landscape', ratio: '5 / 4' },
]

export type SizeOption = { id: string; label: string; price: number }

export const sizeOptions: SizeOption[] = [
  { id: 's', label: '30×40 cm', price: 39 },
  { id: 'm', label: '50×70 cm', price: 59 },
  { id: 'l', label: '61×91 cm', price: 89 },
]

export type FrameOption = { id: string; label: string; price: number; bg: string }

export const frameOptions: FrameOption[] = [
  { id: 'none', label: 'No frame', price: 0, bg: 'transparent' },
  { id: 'oak', label: 'Oak', price: 25, bg: 'oklch(0.82 0.06 75)' },
  { id: 'black', label: 'Black', price: 25, bg: 'oklch(0.2 0 0)' },
  { id: 'white', label: 'White', price: 25, bg: 'oklch(0.98 0 0)' },
]

export type PlacePreset = {
  city: string
  country: string
  coords: string
  lat: number
  lng: number
  zoom: number
}

/** A few example places with real-ish coordinates for the location search */
export const placePresets: PlacePreset[] = [
  { city: 'Lisbon', country: 'Portugal', coords: '38.7223° N / 9.1393° W', lat: 38.7223, lng: -9.1393, zoom: 13 },
  { city: 'New York', country: 'United States', coords: '40.7128° N / 74.0060° W', lat: 40.7128, lng: -74.0060, zoom: 12.5 },
  { city: 'Kyoto', country: 'Japan', coords: '35.0116° N / 135.7681° E', lat: 35.0116, lng: 135.7681, zoom: 13 },
  { city: 'Paris', country: 'France', coords: '48.8566° N / 2.3522° E', lat: 48.8566, lng: 2.3522, zoom: 13 },
  { city: 'Cape Town', country: 'South Africa', coords: '33.9249° S / 18.4241° E', lat: -33.9249, lng: 18.4241, zoom: 13 },
  { city: 'Sydney', country: 'Australia', coords: '33.8688° S / 151.2093° E', lat: -33.8688, lng: 151.2093, zoom: 12.5 },
]
