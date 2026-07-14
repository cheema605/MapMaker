'use client'

import { useEffect, useRef } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'

interface ThemePreviewProps {
  isDarkTheme: boolean
  backgroundColor: string
  waterColor: string
  parkColor: string
  roadMinorColor: string
  roadMinorWidth: number
  roadMajorColor: string
  roadMajorWidth: number
  labelColor: string
  labelHaloColor: string
  showLabels: boolean
  labelFont: 'sans-serif' | 'serif' | 'monospace'
  showParks: boolean
  showBuildings: boolean
  buildingColor: string
  buildingOpacity: number
  extrudeBuildings: boolean
  roadCap: 'round' | 'square' | 'butt'
}

export function ThemePreview({
  isDarkTheme,
  backgroundColor,
  waterColor,
  parkColor,
  roadMinorColor,
  roadMinorWidth,
  roadMajorColor,
  roadMajorWidth,
  labelColor,
  labelHaloColor,
  showLabels,
  labelFont,
  showParks,
  showBuildings,
  buildingColor,
  buildingOpacity,
  extrudeBuildings,
  roadCap,
}: ThemePreviewProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)

  // Initialize map
  useEffect(() => {
    if (!mapContainerRef.current) return

    const STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty'
    const controller = new AbortController()
    let localMap: maplibregl.Map | null = null

    try {
      localMap = new maplibregl.Map({
        container: mapContainerRef.current,
        style: STYLE_URL,
        center: [-9.1393, 38.7223],
        zoom: 13,
        attributionControl: false,
        interactive: false,
      })

      if (controller.signal.aborted) {
        localMap.remove()
        localMap = null
        return
      }

      mapRef.current = localMap
    } catch (err) {
      console.error("Failed to initialize MapLibre preview map:", err)
    }

    return () => {
      controller.abort()
      if (localMap) {
        localMap.remove()
        localMap = null
      }
      mapRef.current = null
    }
  }, [])

  // Apply style updates
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const applyStyles = () => {
      try {
        const layers = map.getStyle().layers || []

        const setPaint = (layerId: string, prop: string, val: any) => {
          if (layers.some((l) => l.id === layerId)) {
            map.setPaintProperty(layerId, prop, val)
          }
        }

        const setLayout = (layerId: string, prop: string, val: any) => {
          if (layers.some((l) => l.id === layerId)) {
            map.setLayoutProperty(layerId, prop, val)
          }
        }

        // Background (Land)
        setPaint('background', 'background-color', backgroundColor)

        // Water
        setPaint('water', 'fill-color', waterColor)
        setPaint('waterway_river', 'line-color', waterColor)
        setPaint('waterway_other', 'line-color', waterColor)

        // Fills / Landuse & Parks (Fixing "skin patches" completely)
        layers.forEach((layer) => {
          if (layer.type === 'fill') {
            const id = layer.id.toLowerCase();
            if (id.includes('water') || id.includes('river') || id.includes('canal') || id.includes('lake') || id.includes('ocean')) {
              return;
            }
            if (id.includes('building')) {
              return;
            }

            const isPark = id.includes('park') || id.includes('wood') || id.includes('grass') || id.includes('forest') || id.includes('garden') || id.includes('cemetery') || id.includes('nature') || id.includes('greenery') || id.includes('national-park');

            if (isPark) {
              setLayout(layer.id, 'visibility', showParks ? 'visible' : 'none');
              if (showParks) {
                setPaint(layer.id, 'fill-color', parkColor);
                setPaint(layer.id, 'fill-opacity', 1);
              }
            } else {
              setPaint(layer.id, 'fill-color', backgroundColor);
              setPaint(layer.id, 'fill-opacity', 1);
            }
          }
        });

        // Roads Styling (Fixing "white roads" dynamically on ALL line layers)
        layers.forEach((layer) => {
          if (layer.type === 'line') {
            const id = layer.id.toLowerCase();

            // Identify road type first so major road casings are not zeroed-out
            const isMajor = id.includes('motorway') || id.includes('trunk') || id.includes('primary') || id.includes('secondary') || id.includes('tertiary') || id.includes('highway');
            // Only genuine road types — exclude railway, transit, pier (non-road line features)
            const isMinor = (id.includes('road') || id.includes('path') || id.includes('footway') || id.includes('pedestrian') || id.includes('cycleway') || id.includes('track') || id.includes('service') || id.includes('link') || id.includes('bridge') || id.includes('tunnel'))
              && !id.includes('railway') && !id.includes('transit') && !id.includes('pier');

            // Hide casings/outlines — but NOT for major road layers (we need them always visible)
            if ((id.includes('casing') || id.includes('outline')) && !isMajor) {
              setPaint(layer.id, 'line-opacity', 0);
              return;
            }

            if (id.includes('water') || id.includes('river') || id.includes('canal') || id.includes('stream')) {
              return;
            }

            if (isMajor) {
              const majorW = id.includes('motorway') ? roadMajorWidth * 1.5 : roadMajorWidth;
              setPaint(layer.id, 'line-color', roadMajorColor);
              // Stay at 1.5px from zoom 1 → 6 (natural major-road tile floor),
              // then ramp up to user width.
              setPaint(layer.id, 'line-width',
                ['interpolate', ['exponential', 1.4], ['zoom'],
                  1, 1.5,
                  6, 1.5,
                  13, majorW,
                  24, majorW
                ]
              );
              setPaint(layer.id, 'line-opacity', 1);
              setLayout(layer.id, 'line-cap', roadCap);
              setLayout(layer.id, 'line-join', roadCap === 'square' ? 'miter' : 'round');
              map.setLayerZoomRange(layer.id, 1, 24);
            } else if (isMinor) {
              setPaint(layer.id, 'line-color', roadMinorColor);
              const isPath = id.includes('path') || id.includes('footway') || id.includes('pedestrian') || id.includes('cycleway') || id.includes('track');
              // Stay at 1px from zoom 1 → 12 (natural minor-road tile floor),
              // then ramp up to user width.
              setPaint(layer.id, 'line-width',
                ['interpolate', ['exponential', 1.4], ['zoom'],
                  1, 1,
                  12, 1,
                  15, roadMinorWidth,
                  24, roadMinorWidth
                ]
              );
              setPaint(layer.id, 'line-opacity', isPath ? 0.35 : 1.0);
              setLayout(layer.id, 'line-cap', roadCap);
              setLayout(layer.id, 'line-join', roadCap === 'square' ? 'miter' : 'round');
              map.setLayerZoomRange(layer.id, 1, 24);
            }
          }
        });



        // Buildings
        if (layers.some((l) => l.id === 'building')) {
          setLayout('building', 'visibility', showBuildings && !extrudeBuildings ? 'visible' : 'none')
          if (showBuildings && !extrudeBuildings) {
            setPaint('building', 'fill-color', buildingColor)
            setPaint('building', 'fill-opacity', buildingOpacity)
          }
        }

        if (extrudeBuildings && showBuildings) {
          if (map.getLayer('building-3d')) {
            map.setLayoutProperty('building-3d', 'visibility', 'visible')
            map.setPaintProperty('building-3d', 'fill-extrusion-color', buildingColor)
            map.setPaintProperty('building-3d', 'fill-extrusion-opacity', buildingOpacity)
          }
        } else {
          if (map.getLayer('building-3d')) {
            map.setLayoutProperty('building-3d', 'visibility', 'none')
          }
        }

        // Labels
        layers.forEach((layer) => {
          if (layer.type === 'symbol') {
            setLayout(layer.id, 'visibility', showLabels ? 'visible' : 'none')
          }
        })

        if (showLabels) {
          const labelLayers = ['label_city', 'label_town', 'label_state', 'label_country_1', 'label_country_2', 'label_country_3']
          labelLayers.forEach((l) => {
            setPaint(l, 'text-color', labelColor)
            setPaint(l, 'text-halo-color', labelHaloColor)
            setPaint(l, 'text-halo-width', 1.5)
          })
        }
      } catch (err) {
        console.error('Failed to apply preview styles:', err)
      }
    }

    // Defer by one animation frame — isStyleLoaded() can be true before
    // MapLibre's internal this.light is initialized, causing the null crash.
    const safeApply = () => {
      requestAnimationFrame(() => {
        if (!map.getContainer()) return;
        applyStyles()
      })
    }

    if (map.isStyleLoaded()) {
      safeApply()
    } else {
      map.once('style.load', safeApply)
    }

  }, [
    backgroundColor,
    waterColor,
    parkColor,
    roadMinorColor,
    roadMinorWidth,
    roadMajorColor,
    roadMajorWidth,
    labelColor,
    labelHaloColor,
    showLabels,
    labelFont,
    showParks,
    showBuildings,
    buildingColor,
    buildingOpacity,
    extrudeBuildings,
    roadCap,
  ])

  return (
    <div className="w-full h-96 rounded-lg border border-border overflow-hidden bg-muted">
      <div ref={mapContainerRef} className="w-full h-full" />
    </div>
  )
}
