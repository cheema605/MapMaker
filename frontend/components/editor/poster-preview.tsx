'use client'

import type { FrameOption, Orientation, PosterStyle, MapTheme } from '@/lib/editor-data'
import { cn } from '@/lib/utils'
import dynamic from 'next/dynamic'
import { Loader2 } from 'lucide-react'

const InteractiveMap = dynamic(() => import('@/components/InteractiveMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-[#0d0d0f] flex items-center justify-center">
      <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
    </div>
  ),
})

type Props = {
  style: PosterStyle
  selectedTheme?: MapTheme | null
  frame: FrameOption
  orientation: Orientation
  title: string
  subtitle: string
  coords: string
  showCoords: boolean
  lat: number
  lng: number
  zoom: number
  onMapChange: (lat: number, lng: number, zoom: number) => void
  font?: string
  showLabels?: boolean
  labelFont?: string
  showInnerBorder?: boolean
  innerBorderColor?: string
  innerBorderWidth?: number
  subtitleFont?: string
  coordsFont?: string
}

const ratioClass: Record<Orientation, string> = {
  portrait: 'aspect-[4/5]',
  square: 'aspect-square',
  landscape: 'aspect-[5/4]',
}

export function PosterPreview({
  style,
  selectedTheme,
  frame,
  orientation,
  title,
  subtitle,
  coords,
  showCoords,
  lat,
  lng,
  zoom,
  onMapChange,
  font = 'sans',
  showLabels = true,
  labelFont = 'sans',
  showInnerBorder = true,
  innerBorderColor = '',
  innerBorderWidth = 2,
  subtitleFont = 'sans',
  coordsFont = 'sans',
}: Props) {
  // Use selected theme ID if available, otherwise use style's basemapTheme
  const themeId = selectedTheme?.id || style.basemapTheme

  return (
    <div className="absolute inset-0 flex items-center justify-center p-4 sm:p-6 lg:p-10 overflow-hidden">
      {/* Blurred background glow */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none">
        <div className="absolute inset-0 scale-115 opacity-25 blur-[75px] saturate-[1.5] transform-gpu">
          <InteractiveMap
            lat={lat}
            lng={lng}
            zoom={zoom}
            theme={themeId}
            styleUrl={selectedTheme?.tileUrl}
            isDarkTheme={selectedTheme?.isDark}
            onMapChange={() => { }}
            useCustomStyles={selectedTheme?.config?.useCustomStyles}
            backgroundColor={selectedTheme?.config?.backgroundColor}
            waterColor={selectedTheme?.config?.waterColor}
            parkColor={selectedTheme?.config?.parkColor}
            roadMinorColor={selectedTheme?.config?.roadMinorColor}
            roadMinorWidth={selectedTheme?.config?.roadMinorWidth}
            roadMajorColor={selectedTheme?.config?.roadMajorColor}
            roadMajorWidth={selectedTheme?.config?.roadMajorWidth}
            labelColor={selectedTheme?.config?.labelColor}
            labelHaloColor={selectedTheme?.config?.labelHaloColor}
            showLabels={false}
            showParks={selectedTheme?.config?.showParks}
            showBuildings={selectedTheme?.config?.showBuildings}
            buildingColor={selectedTheme?.config?.buildingColor}
            buildingOpacity={selectedTheme?.config?.buildingOpacity}
            extrudeBuildings={selectedTheme?.config?.extrudeBuildings}
            roadCap={selectedTheme?.config?.roadCap}
          />
        </div>
        {/* Dark mask overlay to blend the colors smoothly into the dark panel background */}
        <div className="absolute inset-0 bg-[#09090b]/40 backdrop-blur-[1px]" />
      </div>

      {/* Main High-Res Poster Card */}
      <div
        className={cn(
          'w-full max-w-[620px] rounded-sm transition-all duration-300 relative z-10 shadow-2xl shadow-black/35',
          frame.id === 'none' ? 'p-0' : 'p-4 sm:p-6',
        )}
        style={{ background: frame.id === 'none' ? undefined : frame.bg }}
      >
        <div
          className={cn('flex flex-col overflow-hidden shadow-xl', ratioClass[orientation])}
          style={{ background: style.panel }}
        >
          {/* Map area */}
          <div className="relative min-h-0 flex-1">
            <InteractiveMap
              lat={lat}
              lng={lng}
              zoom={zoom}
              theme={themeId}
              styleUrl={selectedTheme?.tileUrl}
              isDarkTheme={selectedTheme?.isDark}
              onMapChange={onMapChange}
              useCustomStyles={selectedTheme?.config?.useCustomStyles}
              backgroundColor={selectedTheme?.config?.backgroundColor}
              waterColor={selectedTheme?.config?.waterColor}
              parkColor={selectedTheme?.config?.parkColor}
              roadMinorColor={selectedTheme?.config?.roadMinorColor}
              roadMinorWidth={selectedTheme?.config?.roadMinorWidth}
              roadMajorColor={selectedTheme?.config?.roadMajorColor}
              roadMajorWidth={selectedTheme?.config?.roadMajorWidth}
              labelColor={selectedTheme?.config?.labelColor}
              labelHaloColor={selectedTheme?.config?.labelHaloColor}
              showLabels={showLabels}
              labelFont={labelFont === 'sans' ? 'sans-serif' : labelFont === 'serif' ? 'serif' : 'monospace'}
              showParks={selectedTheme?.config?.showParks}
              showBuildings={selectedTheme?.config?.showBuildings}
              buildingColor={selectedTheme?.config?.buildingColor}
              buildingOpacity={selectedTheme?.config?.buildingOpacity}
              extrudeBuildings={selectedTheme?.config?.extrudeBuildings}
              roadCap={selectedTheme?.config?.roadCap}
            />

            {/* Real-time customizable Map Inner Border Frame Overlay */}
            {showInnerBorder && (
              <div
                className="absolute inset-0 pointer-events-none z-10"
                style={{
                  borderColor: innerBorderColor || style.text,
                  borderWidth: `${innerBorderWidth}px`,
                  borderStyle: 'solid'
                }}
              />
            )}
          </div>

          {/* Caption panel */}
          <div
            className="flex shrink-0 flex-col items-center px-4 py-4 text-center"
            style={{ background: style.panel, color: style.text }}
          >
            <h3 className={cn(
              "text-2xl leading-none tracking-tight text-balance sm:text-3xl",
              font === 'serif' ? 'font-serif italic font-bold' :
                font === 'mono' ? 'font-mono uppercase' :
                  font === 'pinyon' ? 'font-pinyon normal-case text-4xl sm:text-5xl py-0.5' :
                    font === 'greatvibes' ? 'font-greatvibes normal-case text-4xl sm:text-5xl py-0.5' :
                      font === 'cinzel' ? 'font-cinzel font-bold uppercase' :
                        font === 'playfair' ? 'font-playfair font-semibold uppercase' :
                          'font-sans font-bold uppercase'
            )}>
              {title || 'Your City'}
            </h3>
            {subtitle && (
              <p
                className={cn(
                  "mt-1.5 text-[0.65rem] font-medium tracking-[0.25em]",
                  subtitleFont === 'serif' ? 'font-serif italic' :
                    subtitleFont === 'mono' ? 'font-mono uppercase' :
                      subtitleFont === 'pinyon' ? 'font-pinyon normal-case text-sm font-normal tracking-normal mt-0.5' :
                        subtitleFont === 'greatvibes' ? 'font-greatvibes normal-case text-sm font-normal tracking-normal mt-0.5' :
                          subtitleFont === 'cinzel' ? 'font-cinzel uppercase' :
                            subtitleFont === 'playfair' ? 'font-playfair uppercase' :
                              'font-sans uppercase'
                )}
                style={{ color: style.muted }}
              >
                {subtitle}
              </p>
            )}
            {showCoords && coords && (
              <p
                className={cn(
                  "mt-1 text-[0.6rem] tracking-[0.15em]",
                  coordsFont === 'serif' ? 'font-serif' :
                    coordsFont === 'mono' ? 'font-mono' :
                      coordsFont === 'pinyon' ? 'font-pinyon normal-case text-[0.8rem] font-normal tracking-normal mt-0.5' :
                        coordsFont === 'greatvibes' ? 'font-greatvibes normal-case text-[0.8rem] font-normal tracking-normal mt-0.5' :
                          coordsFont === 'cinzel' ? 'font-cinzel' :
                            coordsFont === 'playfair' ? 'font-playfair' :
                              'font-sans'
                )}
                style={{ color: style.muted }}
              >
                {coords}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
