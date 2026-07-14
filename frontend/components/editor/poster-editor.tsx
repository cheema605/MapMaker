'use client'

import Link from 'next/link'
import { useMemo, useState, useEffect } from 'react'
import {
  ArrowLeft,
  Bookmark,
  Check,
  Frame as FrameIcon,
  MapPin,
  Palette,
  Ruler,
  Search,
  ShoppingCart,
  Type,
  Loader2,
  Sliders
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PosterPreview } from '@/components/editor/poster-preview'
import {
  frameOptions,
  orientations,
  placePresets,
  posterStyles,
  sizeOptions,
  type Orientation,
  type MapTheme,
} from '@/lib/editor-data'
import { cn } from '@/lib/utils'
import { useAuth } from '@/lib/auth-context'
import LocationSearch from '@/components/LocationSearch'
import { latLngToDMS } from '@/lib/map-utils'

interface ColorPickerProps {
  label: string;
  value: string;
  themeDefault?: string;
  onChange: (val: string) => void;
  disabled?: boolean;
}

function ColorPickerInput({ label, value, themeDefault, onChange, disabled }: ColorPickerProps) {
  const displayVal = value || themeDefault || '#ffffff';

  const handleTextChange = (txt: string) => {
    let formatted = txt.trim();
    if (formatted.length === 0) {
      onChange('');
      return;
    }
    if (!formatted.startsWith('#')) {
      formatted = `#${formatted}`;
    }
    if (/^#[0-9A-F]{0,6}$/i.test(formatted)) {
      onChange(formatted);
    }
  };

  return (
    <div className="flex flex-col gap-1 w-full bg-muted/20 border border-border p-2 rounded-xl">
      <span className="text-[10px] text-zinc-400 font-semibold text-center">{label}</span>
      <div className="flex items-center gap-1.5 justify-center mt-0.5">
        <div className="relative w-8 h-8 rounded-lg overflow-hidden border border-border shrink-0">
          <input
            type="color"
            value={displayVal.length === 7 ? displayVal : '#ffffff'}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            className="absolute inset-0 w-[200%] h-[200%] -translate-x-1/4 -translate-y-1/4 cursor-pointer"
          />
        </div>
        <input
          type="text"
          value={value}
          onChange={(e) => handleTextChange(e.target.value)}
          disabled={disabled}
          placeholder={themeDefault || '#ffffff'}
          className="w-16 h-8 text-[11px] bg-background border border-border rounded-lg text-center font-mono focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50 text-white"
        />
      </div>
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="border-b border-border px-5 py-5">
      <div className="mb-3 flex items-center gap-2 text-sm font-medium">
        <Icon className="size-4 text-primary" />
        {title}
      </div>
      {children}
    </div>
  )
}

function Pill({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-full border px-3 py-1.5 text-sm transition-colors cursor-pointer',
        active
          ? 'border-primary bg-accent text-accent-foreground'
          : 'border-border hover:bg-muted',
      )}
    >
      {children}
    </button>
  )
}

export function PosterEditor() {
  const { user, token } = useAuth()
  const [dbFrames, setDbFrames] = useState<any[]>([])
  const [dbThemes, setDbThemes] = useState<MapTheme[]>([])
  const [selectedTheme, setSelectedTheme] = useState<MapTheme | null>(null)

  const [lat, setLat] = useState(placePresets[0].lat)
  const [lng, setLng] = useState(placePresets[0].lng)
  const [zoom, setZoom] = useState(placePresets[0].zoom)

  const [place, setPlace] = useState(placePresets[0])
  const [style, setStyle] = useState(posterStyles[0])
  const [orientation, setOrientation] = useState<Orientation>('portrait')
  const [size, setSize] = useState(sizeOptions[1])
  const [frame, setFrame] = useState(frameOptions[1])
  const [title, setTitle] = useState(placePresets[0].city.toUpperCase())
  const [subtitle, setSubtitle] = useState(placePresets[0].country)
  const [showCoords, setShowCoords] = useState(true)
  const [titleEdited, setTitleEdited] = useState(false)

  const [checkoutLoading, setCheckoutLoading] = useState(false)
  const [saveLoading, setSaveLoading] = useState(false)
  const [fontStyle, setFontStyle] = useState<string>('sans')
  const [showLabels, setShowLabels] = useState(false)
  const [labelFont, setLabelFont] = useState<string>('sans')
  const [subtitleFont, setSubtitleFont] = useState<string>('sans')
  const [coordsFont, setCoordsFont] = useState<string>('sans')

  // Color overrides states (empty string means falling back to preset values)
  const [customPanelColor, setCustomPanelColor] = useState<string>('')
  const [customTextColor, setCustomTextColor] = useState<string>('')
  const [customMutedColor, setCustomMutedColor] = useState<string>('')
  const [customMapLabelColor, setCustomMapLabelColor] = useState<string>('')
  const [customMapLabelHaloColor, setCustomMapLabelHaloColor] = useState<string>('')

  // Inner border customization overrides
  const [showInnerBorder, setShowInnerBorder] = useState<boolean>(true)
  const [innerBorderColor, setInnerBorderColor] = useState<string>('')
  const [innerBorderWidth, setInnerBorderWidth] = useState<number>(2)

  // Customized Map vector layer colors
  const [customBgColor, setCustomBgColor] = useState<string>('')
  const [customWaterColor, setCustomWaterColor] = useState<string>('')
  const [customParkColor, setCustomParkColor] = useState<string>('')
  const [customRoadMinorColor, setCustomRoadMinorColor] = useState<string>('')
  const [customRoadMajorColor, setCustomRoadMajorColor] = useState<string>('')

  useEffect(() => {
    fetch("http://localhost:8000/api/client/frames")
      .then((res) => {
        if (res.ok) return res.json()
        throw new Error("Failed to load frames")
      })
      .then((data) => setDbFrames(data))
      .catch((err) => console.error(err))
  }, [])

  useEffect(() => {
    fetch("http://localhost:8000/api/client/themes")
      .then((res) => {
        if (res.ok) return res.json()
        throw new Error("Failed to load themes")
      })
      .then((data) => {
        setDbThemes(data)
        if (data.length > 0) setSelectedTheme(data[0])
      })
      .catch((err) => console.error(err))
  }, [])

  useEffect(() => {
    const savedConfigRaw = localStorage.getItem("mapmaker_current_config")
    if (savedConfigRaw) {
      try {
        const config = JSON.parse(savedConfigRaw)
        if (config.lat) setLat(config.lat)
        if (config.lng) setLng(config.lng)
        if (config.zoom) setZoom(config.zoom)
        if (config.title) setTitle(config.title)
        if (config.subtitle) setSubtitle(config.subtitle)
        if (config.showCoordinates !== undefined) setShowCoords(config.showCoordinates)
        
        // Find matching theme from database
        if (config.theme && dbThemes.length > 0) {
          const matchTheme = dbThemes.find(t => t.id === config.theme)
          if (matchTheme) {
            setSelectedTheme(matchTheme)
          } else {
            // Fallback to first theme if not found
            setSelectedTheme(dbThemes[0])
          }
        }
        
        setPlace({
          city: config.title || "Custom",
          country: config.subtitle || "",
          coords: `${config.lat}° N / ${config.lng}° W`,
          lat: config.lat,
          lng: config.lng,
          zoom: config.zoom
        })
      } catch (e) {
        console.error(e)
      } finally {
        localStorage.removeItem("mapmaker_current_config")
      }
    }
  }, [dbThemes])

  const handleMapChange = (newLat: number, newLng: number, newZoom: number) => {
    setLat(newLat)
    setLng(newLng)
    setZoom(newZoom)
  }

  const handleCheckout = async (bypass = false) => {
    let targetFrameId = 1
    if (frame.id !== 'none' && dbFrames.length > 0) {
      const match = dbFrames.find((f) => f.name.toLowerCase().includes(frame.id))
      if (match) targetFrameId = match.id
    }

    setCheckoutLoading(true)
    try {
      const res = await fetch("http://localhost:8000/api/client/checkout", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          frame_id: targetFrameId,
          map_config: {
            lat,
            lng,
            zoom,
            theme: selectedTheme?.id || style.basemapTheme,
            layout: "classic",
            title,
            subtitle,
            showCoordinates: showCoords,
            font: fontStyle,
            subtitleFont: subtitleFont,
            coordsFont: coordsFont,
            showLabels: showLabels,
            labelFont: labelFont,
            showInnerBorder: showInnerBorder,
            innerBorderColor: innerBorderColor,
            innerBorderWidth: innerBorderWidth,
            useCustomStyles: true,
            backgroundColor: customBgColor || selectedTheme?.config?.backgroundColor || selectedTheme?.swatchColors?.[0] || '#ffffff',
            waterColor: customWaterColor || selectedTheme?.config?.waterColor || selectedTheme?.swatchColors?.[1] || '#cbdbe5',
            parkColor: customParkColor || selectedTheme?.config?.parkColor || '#d8ecd0',
            roadMinorColor: customRoadMinorColor || selectedTheme?.config?.roadMinorColor || '#ffffff',
            roadMinorWidth: selectedTheme?.config?.roadMinorWidth ?? 10,
            roadMajorColor: customRoadMajorColor || selectedTheme?.config?.roadMajorColor || selectedTheme?.swatchColors?.[2] || '#e9ac63',
            roadMajorWidth: selectedTheme?.config?.roadMajorWidth ?? 10,
            labelColor: customMapLabelColor || selectedTheme?.config?.labelColor || customTextColor || style.text,
            labelHaloColor: customMapLabelHaloColor || selectedTheme?.config?.labelHaloColor || customPanelColor || style.panel,
            customPanelColor: customPanelColor || style.panel,
            customTextColor: customTextColor || style.text,
            customMutedColor: customMutedColor || style.muted,
          },
          customer_email: user?.email || "guest@example.com",
          bypass_payment: bypass,
        }),
      })
      if (!res.ok) throw new Error("Checkout failed")
      const data = await res.json()
      if (data.checkout_url) window.location.href = data.checkout_url
    } catch (err) {
      console.error(err)
      alert("Checkout failed. Check backend connection.")
    } finally {
      setCheckoutLoading(false)
    }
  }

  const handleSaveDesign = async () => {
    if (!token) {
      alert("Please sign in to save designs to your dashboard.")
      return
    }
    setSaveLoading(true)
    try {
      const res = await fetch("http://localhost:8000/api/client/designs", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: `${title} Design`,
          map_config: {
            lat,
            lng,
            zoom,
            theme: selectedTheme?.id || style.basemapTheme,
            layout: "classic",
            title,
            subtitle,
            showCoordinates: showCoords,
            font: fontStyle,
            subtitleFont: subtitleFont,
            coordsFont: coordsFont,
            showLabels: showLabels,
            labelFont: labelFont,
            showInnerBorder: showInnerBorder,
            innerBorderColor: innerBorderColor,
            innerBorderWidth: innerBorderWidth,
            useCustomStyles: true,
            backgroundColor: customBgColor || selectedTheme?.config?.backgroundColor || selectedTheme?.swatchColors?.[0] || '#ffffff',
            waterColor: customWaterColor || selectedTheme?.config?.waterColor || selectedTheme?.swatchColors?.[1] || '#cbdbe5',
            parkColor: customParkColor || selectedTheme?.config?.parkColor || '#d8ecd0',
            roadMinorColor: customRoadMinorColor || selectedTheme?.config?.roadMinorColor || '#ffffff',
            roadMinorWidth: selectedTheme?.config?.roadMinorWidth ?? 10,
            roadMajorColor: customRoadMajorColor || selectedTheme?.config?.roadMajorColor || selectedTheme?.swatchColors?.[2] || '#e9ac63',
            roadMajorWidth: selectedTheme?.config?.roadMajorWidth ?? 10,
            labelColor: customMapLabelColor || selectedTheme?.config?.labelColor || customTextColor || style.text,
            labelHaloColor: customMapLabelHaloColor || selectedTheme?.config?.labelHaloColor || customPanelColor || style.panel,
            customPanelColor: customPanelColor || style.panel,
            customTextColor: customTextColor || style.text,
            customMutedColor: customMutedColor || style.muted,
          },
        }),
      })
      if (res.ok) {
        alert("Design saved successfully to your dashboard!")
      } else {
        throw new Error("Failed to save design")
      }
    } catch (err) {
      console.error(err)
      alert("Failed to save design. Check backend connection.")
    } finally {
      setSaveLoading(false)
    }
  }

  const total = size.price + frame.price

  // Resolve overrides for styles (non-map parts)
  const resolvedStyle = {
    ...style,
    panel: customPanelColor || style.panel,
    text: customTextColor || style.text,
    muted: customMutedColor || style.muted,
  }

  // Resolve overrides for vector theme
  const resolvedTheme = selectedTheme
    ? {
        ...selectedTheme,
        config: {
          ...(selectedTheme.config || {}),
          useCustomStyles: true,
          backgroundColor: customBgColor || selectedTheme.config?.backgroundColor || selectedTheme.swatchColors?.[0] || '#ffffff',
          waterColor: customWaterColor || selectedTheme.config?.waterColor || selectedTheme.swatchColors?.[1] || '#cbdbe5',
          parkColor: customParkColor || selectedTheme.config?.parkColor || '#d8ecd0',
          roadMinorColor: customRoadMinorColor || selectedTheme.config?.roadMinorColor || '#ffffff',
          roadMinorWidth: selectedTheme.config?.roadMinorWidth ?? 10,
          roadMajorColor: customRoadMajorColor || selectedTheme.config?.roadMajorColor || selectedTheme.swatchColors?.[2] || '#e9ac63',
          roadMajorWidth: selectedTheme.config?.roadMajorWidth ?? 10,
          labelColor: customMapLabelColor || selectedTheme.config?.labelColor || customTextColor || style.text,
          labelHaloColor: customMapLabelHaloColor || selectedTheme.config?.labelHaloColor || customPanelColor || style.panel,
          showLabels: showLabels,
          labelFont: labelFont,
          showParks: selectedTheme.config?.showParks !== false,
          showBuildings: selectedTheme.config?.showBuildings || false,
          buildingColor: selectedTheme.config?.buildingColor || '#cccccc',
          buildingOpacity: selectedTheme.config?.buildingOpacity ?? 0.6,
          extrudeBuildings: !!selectedTheme.config?.extrudeBuildings,
          roadCap: selectedTheme.config?.roadCap || 'round',
        },
      }
    : null

  return (
    <div className="flex min-h-svh flex-col">
      {/* Top bar */}
      <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <Button
          variant="ghost"
          size="lg"
          nativeButton={false}
          render={<Link href="/dashboard" />}
        >
          <ArrowLeft className="size-4" data-icon="inline-start" />
          Back
        </Button>
        <span className="truncate font-serif text-lg tracking-tight">
          New poster
        </span>
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="lg" 
            className="hidden sm:inline-flex"
            onClick={handleSaveDesign}
            disabled={saveLoading}
          >
            {saveLoading ? <Loader2 className="size-4 animate-spin" /> : <Bookmark className="size-4" data-icon="inline-start" />}
            Save
          </Button>
          <Button size="lg" onClick={() => handleCheckout(false)} disabled={checkoutLoading}>
            {checkoutLoading ? <Loader2 className="size-4 animate-spin" /> : <ShoppingCart className="size-4" data-icon="inline-start" />}
            <span className="hidden sm:inline">Add to cart ·</span> ${total}
          </Button>
        </div>
      </header>

      <div className="flex flex-1 flex-col lg:flex-row">
        {/* Preview canvas */}
        <div className="flex flex-1 items-center justify-center bg-muted/40 p-6 sm:p-10 lg:p-16 relative">
          <PosterPreview
            style={resolvedStyle}
            selectedTheme={resolvedTheme}
            frame={frame}
            orientation={orientation}
            title={title}
            subtitle={subtitle}
            coords={latLngToDMS(lat, lng)}
            showCoords={showCoords}
            lat={lat}
            lng={lng}
            zoom={zoom}
            onMapChange={handleMapChange}
            font={fontStyle}
            showLabels={showLabels}
            labelFont={labelFont}
            subtitleFont={subtitleFont}
            coordsFont={coordsFont}
            showInnerBorder={showInnerBorder}
            innerBorderColor={innerBorderColor}
            innerBorderWidth={innerBorderWidth}
          />
        </div>

        {/* Controls panel */}
        <aside className="w-full shrink-0 overflow-y-auto border-t border-border bg-card lg:h-svh lg:w-96 lg:border-l lg:border-t-0">
          {/* Location */}
          <Section icon={MapPin} title="Location">
            <LocationSearch
              onSelectLocation={(selectedLat, selectedLng, name) => {
                setLat(selectedLat)
                setLng(selectedLng)
                setZoom(13)
                const parts = name.split(",")
                const city = parts[0]?.trim() || ""
                const country = parts[1]?.trim() || ""
                setPlace({
                  city,
                  country,
                  coords: `${selectedLat.toFixed(4)}° N / ${selectedLng.toFixed(4)}° W`,
                  lat: selectedLat,
                  lng: selectedLng,
                  zoom: 13
                })
                if (!titleEdited) {
                  setTitle(city.toUpperCase())
                  setSubtitle(country)
                }
              }}
            />
            <div className="mt-3 flex items-center gap-2 rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
              <MapPin className="size-3.5 text-primary" />
              {place.city}, {place.country} · {latLngToDMS(lat, lng)}
            </div>
          </Section>

          {/* Color style */}
          <Section icon={Palette} title="Color style">
            <div className="grid grid-cols-2 gap-2">
              {dbThemes.length > 0 ? (
                dbThemes.map((theme) => (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setSelectedTheme(theme)}
                    className={cn(
                      'flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors cursor-pointer',
                      selectedTheme?.id === theme.id
                        ? 'border-primary bg-accent text-accent-foreground'
                        : 'border-border hover:bg-muted',
                    )}
                  >
                    <span
                      className="size-4 shrink-0 rounded-full border border-black/10"
                      style={{ background: theme.swatchColors[0] || '#cccccc' }}
                    />
                    <span className="truncate">{theme.label}</span>
                  </button>
                ))
              ) : (
                <div className="col-span-2 text-center py-4 text-sm text-muted-foreground">
                  Loading themes...
                </div>
              )}
            </div>
          </Section>

          {/* Custom colors override */}
          <Section icon={Sliders} title="Custom colors">
            <div className="space-y-4 text-xs font-semibold text-muted-foreground">
              <div className="grid grid-cols-2 gap-3">
                <ColorPickerInput
                  label="Land Background"
                  value={customBgColor}
                  themeDefault={selectedTheme?.config?.backgroundColor || selectedTheme?.swatchColors?.[0] || '#ffffff'}
                  onChange={(val) => setCustomBgColor(val)}
                />
                <ColorPickerInput
                  label="Water Fill"
                  value={customWaterColor}
                  themeDefault={selectedTheme?.config?.waterColor || selectedTheme?.swatchColors?.[1] || '#cbdbe5'}
                  onChange={(val) => setCustomWaterColor(val)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <ColorPickerInput
                  label="Parks Fill"
                  value={customParkColor}
                  themeDefault={selectedTheme?.config?.parkColor || '#d8ecd0'}
                  onChange={(val) => setCustomParkColor(val)}
                />
                <ColorPickerInput
                  label="Minor Streets"
                  value={customRoadMinorColor}
                  themeDefault={selectedTheme?.config?.roadMinorColor || '#ffffff'}
                  onChange={(val) => setCustomRoadMinorColor(val)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <ColorPickerInput
                  label="Highways Fill"
                  value={customRoadMajorColor}
                  themeDefault={selectedTheme?.config?.roadMajorColor || selectedTheme?.swatchColors?.[2] || '#e9ac63'}
                  onChange={(val) => setCustomRoadMajorColor(val)}
                />
                <ColorPickerInput
                  label="Map Labels"
                  value={customMapLabelColor}
                  themeDefault={selectedTheme?.config?.labelColor || customTextColor || style.text}
                  onChange={(val) => setCustomMapLabelColor(val)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <ColorPickerInput
                  label="Map Labels Halo"
                  value={customMapLabelHaloColor}
                  themeDefault={selectedTheme?.config?.labelHaloColor || customPanelColor || style.panel}
                  onChange={(val) => setCustomMapLabelHaloColor(val)}
                />
                <ColorPickerInput
                  label="Poster Background"
                  value={customPanelColor}
                  themeDefault={style.panel}
                  onChange={(val) => setCustomPanelColor(val)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <ColorPickerInput
                  label="Poster Title Text"
                  value={customTextColor}
                  themeDefault={style.text}
                  onChange={(val) => setCustomTextColor(val)}
                />
                <ColorPickerInput
                  label="Poster Muted Text"
                  value={customMutedColor}
                  themeDefault={style.muted}
                  onChange={(val) => setCustomMutedColor(val)}
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setCustomBgColor('')
                  setCustomWaterColor('')
                  setCustomParkColor('')
                  setCustomRoadMinorColor('')
                  setCustomRoadMajorColor('')
                  setCustomMapLabelColor('')
                  setCustomMapLabelHaloColor('')
                  setCustomPanelColor('')
                  setCustomTextColor('')
                  setCustomMutedColor('')
                }}
                className="w-full text-center text-[10px] text-zinc-500 hover:text-primary transition-colors font-bold uppercase mt-1 cursor-pointer"
              >
                Reset overrides to theme preset
              </button>
            </div>
          </Section>

          {/* Inner border settings */}
          <Section icon={FrameIcon} title="Inner border">
            <div className="space-y-3 text-xs font-semibold text-muted-foreground">
              <button
                type="button"
                onClick={() => setShowInnerBorder((v) => !v)}
                className="flex w-full items-center justify-between rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted cursor-pointer"
              >
                <span>Show inner border</span>
                <span
                  className={cn(
                    'flex size-5 items-center justify-center rounded-full border transition-colors shrink-0',
                    showInnerBorder
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border',
                  )}
                >
                  {showInnerBorder && <Check className="size-3.5" />}
                </span>
              </button>

              {showInnerBorder && (
                <div className="space-y-3 pt-2">
                  <ColorPickerInput
                    label="Border Color"
                    value={innerBorderColor}
                    themeDefault={customTextColor || style.text}
                    onChange={(val) => setInnerBorderColor(val)}
                  />

                  <div className="space-y-1.5 bg-muted/20 border border-border p-3 rounded-xl">
                    <div className="flex justify-between items-center text-[10px]">
                      <span>Border Width</span>
                      <span>{innerBorderWidth}px</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      step="1"
                      value={innerBorderWidth}
                      onChange={(e) => setInnerBorderWidth(parseInt(e.target.value))}
                      className="w-full accent-primary bg-secondary h-1 rounded cursor-pointer"
                    />
                  </div>
                </div>
              )}
            </div>
          </Section>

          {/* Orientation */}
          <Section icon={Ruler} title="Orientation">
            <div className="flex flex-wrap gap-2">
              {orientations.map((o) => (
                <Pill
                  key={o.id}
                  active={orientation === o.id}
                  onClick={() => setOrientation(o.id)}
                >
                  {o.name}
                </Pill>
              ))}
            </div>
          </Section>

          {/* Size */}
          <Section icon={Ruler} title="Size">
            <div className="flex flex-wrap gap-2">
              {sizeOptions.map((s) => (
                <Pill key={s.id} active={size.id === s.id} onClick={() => setSize(s)}>
                  {s.label}
                </Pill>
              ))}
            </div>
          </Section>

          {/* Frame */}
          <Section icon={FrameIcon} title="Frame">
            <div className="flex flex-wrap gap-2">
              {frameOptions.map((f) => (
                <Pill
                  key={f.id}
                  active={frame.id === f.id}
                  onClick={() => setFrame(f)}
                >
                  {f.label}
                  {f.price > 0 && (
                    <span className="ml-1 text-xs text-muted-foreground">
                      +${f.price}
                    </span>
                  )}
                </Pill>
              ))}
            </div>
          </Section>

          {/* Text */}
          <Section icon={Type} title="Text">
            <div className="flex flex-col gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs text-muted-foreground font-semibold">Title</span>
                <input
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value)
                    setTitleEdited(true)
                  }}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs text-muted-foreground font-semibold">Subtitle</span>
                <input
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
                />
              </label>
              <button
                type="button"
                onClick={() => setShowCoords((v) => !v)}
                className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted cursor-pointer"
              >
                <span className="font-semibold text-xs text-muted-foreground">Show coordinates</span>
                <span
                  className={cn(
                    'flex size-5 items-center justify-center rounded-full border transition-colors',
                    showCoords
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border',
                  )}
                >
                  {showCoords && <Check className="size-3.5" />}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowLabels((v) => !v)}
                className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted cursor-pointer mt-1"
              >
                <span className="font-semibold text-xs text-muted-foreground text-left">Show map labels (streets & landmarks)</span>
                <span
                  className={cn(
                    'flex size-5 items-center justify-center rounded-full border transition-colors shrink-0',
                    showLabels
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border',
                  )}
                >
                  {showLabels && <Check className="size-3.5" />}
                </span>
              </button>

              {showLabels && (
                <div className="flex flex-col gap-1.5 mt-2">
                  <span className="text-xs text-muted-foreground font-semibold">Map Labels Font</span>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setLabelFont('sans')}
                      className={cn(
                        'rounded-lg border py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                        labelFont === 'sans'
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border hover:bg-muted text-muted-foreground',
                      )}
                    >
                      Sans
                    </button>
                    <button
                      type="button"
                      onClick={() => setLabelFont('serif')}
                      className={cn(
                        'rounded-lg border py-1.5 text-xs font-semibold font-serif italic transition-colors cursor-pointer',
                        labelFont === 'serif'
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border hover:bg-muted text-muted-foreground',
                      )}
                    >
                      Serif
                    </button>
                    <button
                      type="button"
                      onClick={() => setLabelFont('mono')}
                      className={cn(
                        'rounded-lg border py-1.5 text-xs font-semibold font-mono transition-colors cursor-pointer',
                        labelFont === 'mono'
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border hover:bg-muted text-muted-foreground',
                      )}
                    >
                      Mono
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-1.5 mt-2">
                <span className="text-xs text-muted-foreground font-semibold">Title Font (Map Name)</span>
                <select
                  value={fontStyle}
                  onChange={(e) => setFontStyle(e.target.value)}
                  className="w-full bg-[#141416] border border-border text-[#e4e4e7] rounded-lg px-3 py-2 text-sm outline-none focus-visible:ring-1 focus-visible:ring-primary font-medium cursor-pointer"
                >
                  <option value="sans">Sans-Serif (Geist Sans)</option>
                  <option value="serif">Classic Serif (Instrument Serif)</option>
                  <option value="mono">Monospace (Geist Mono)</option>
                  <option value="pinyon">Calligraphy Cursive (Pinyon Script)</option>
                  <option value="greatvibes">Elegant Cursive (Great Vibes)</option>
                  <option value="cinzel">Luxury Display (Cinzel Decorative)</option>
                  <option value="playfair">Premium Serif (Playfair Display)</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5 mt-2">
                <span className="text-xs text-muted-foreground font-semibold">Subtitle Font</span>
                <select
                  value={subtitleFont}
                  onChange={(e) => setSubtitleFont(e.target.value)}
                  className="w-full bg-[#141416] border border-border text-[#e4e4e7] rounded-lg px-3 py-2 text-sm outline-none focus-visible:ring-1 focus-visible:ring-primary font-medium cursor-pointer"
                >
                  <option value="sans">Sans-Serif (Geist Sans)</option>
                  <option value="serif">Classic Serif (Instrument Serif)</option>
                  <option value="mono">Monospace (Geist Mono)</option>
                  <option value="pinyon">Calligraphy Cursive (Pinyon Script)</option>
                  <option value="greatvibes">Elegant Cursive (Great Vibes)</option>
                  <option value="cinzel">Luxury Display (Cinzel Decorative)</option>
                  <option value="playfair">Premium Serif (Playfair Display)</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5 mt-2">
                <span className="text-xs text-muted-foreground font-semibold">Coordinates Font</span>
                <select
                  value={coordsFont}
                  onChange={(e) => setCoordsFont(e.target.value)}
                  className="w-full bg-[#141416] border border-border text-[#e4e4e7] rounded-lg px-3 py-2 text-sm outline-none focus-visible:ring-1 focus-visible:ring-primary font-medium cursor-pointer"
                >
                  <option value="sans">Sans-Serif (Geist Sans)</option>
                  <option value="serif">Classic Serif (Instrument Serif)</option>
                  <option value="mono">Monospace (Geist Mono)</option>
                  <option value="pinyon">Calligraphy Cursive (Pinyon Script)</option>
                  <option value="greatvibes">Elegant Cursive (Great Vibes)</option>
                  <option value="cinzel">Luxury Display (Cinzel Decorative)</option>
                  <option value="playfair">Premium Serif (Playfair Display)</option>
                </select>
              </div>
            </div>
          </Section>

          {/* Summary */}
          <div className="px-5 py-5">
            <div className="rounded-lg border border-border bg-background p-4">
              <div className="flex items-center justify-between text-sm font-medium">
                <span className="text-muted-foreground">Print · {size.label}</span>
                <span>${size.price}</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-sm font-medium">
                <span className="text-muted-foreground">
                  Frame · {frame.label}
                </span>
                <span>{frame.price ? `$${frame.price}` : 'Free'}</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-sm font-medium">
                <span className="text-muted-foreground">Delivery</span>
                <span className="text-primary">Free</span>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-base font-semibold">
                <span>Total</span>
                <span>${total}</span>
              </div>
              <Button className="mt-4 w-full cursor-pointer" size="lg" onClick={() => handleCheckout(false)} disabled={checkoutLoading}>
                {checkoutLoading ? <Loader2 className="size-4 animate-spin" /> : <ShoppingCart className="size-4" data-icon="inline-start" />}
                Add to cart
              </Button>
              <Button variant="outline" className="mt-2 w-full cursor-pointer" size="lg" onClick={handleSaveDesign} disabled={saveLoading}>
                {saveLoading ? <Loader2 className="size-4 animate-spin" /> : <Bookmark className="size-4" data-icon="inline-start" />}
                Save design
              </Button>
              <button
                onClick={() => handleCheckout(true)}
                disabled={checkoutLoading}
                className="mt-3 w-full text-center text-[10px] uppercase font-bold text-zinc-400 hover:text-zinc-600 transition-colors"
              >
                Bypass Card Payment (Stripe test mode)
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
