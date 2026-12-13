import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Activity,
  Compass,
  Layers,
  Loader2,
  LocateFixed,
  MapPin,
  Pentagon,
  Radar,
  Search,
  Trash2,
  Undo2,
} from 'lucide-react';
import type { SiteHunterCandidate } from './analysisConfig';
import type { Era5SiteData } from './windPhysics';
import {
  estimateRecommendedMaxTurbines,
  type LatLngPoint,
  type PolygonAreaMetrics,
} from './parcelGeometry';
import {
  NEARBY_RADIUS_OPTIONS,
  TURKEY_BOUNDARY_POLYGON,
  buildGeodesicCirclePolygon,
  estimateFarmEngineeringDetails,
  formatScanRadiusLabel,
  formatWindFarmCountry,
  formatWindFarmDisplayName,
  formatWindFarmProvince,
  getGeodesicPointAtBearing,
  parseWindFarmOwner,
  type LiveFarmMeasurement,
  type NearbyRadiusKm,
  type NearbyWindFarm,
} from './globalWindFarms';
import { TermHelpButton } from './TermHelpButton';

export type MapLayerKey = 'harita' | 'koyu' | 'uydu' | 'topo';
export type MapSelectionMode = 'point' | 'polygon';

const TILE_LAYERS: Record<
  MapLayerKey,
  { url: string; attribution: string; labelTr: string; labelEn: string }
> = {
  harita: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    labelTr: 'Harita',
    labelEn: 'Map',
  },
  koyu: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    labelTr: 'Koyu',
    labelEn: 'Dark',
  },
  uydu: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; OpenStreetMap contributors',
    labelTr: 'Uydu',
    labelEn: 'Satellite',
  },
  topo: {
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors, SRTM | OpenTopoMap',
    labelTr: 'Topo',
    labelEn: 'Topo',
  },
};

interface GeocodeSuggestion {
  name: string;
  lat: number;
  lng: number;
}

interface LeafletWindMapProps {
  lat: number;
  lng: number;
  siteTitle: string;
  elevationM: number;
  era5: Era5SiteData;
  era5Loading: boolean;
  language: 'tr' | 'en';
  theme: 'light' | 'dark';
  candidates: SiteHunterCandidate[];
  selectionMode: MapSelectionMode;
  onSelectionModeChange: (mode: MapSelectionMode) => void;
  polygonPoints: LatLngPoint[];
  polygonMetrics: PolygonAreaMetrics;
  rotorDiameterM: number;
  onAddPolygonPoint: (point: LatLngPoint) => void;
  onUndoPolygonPoint: () => void;
  onClearPolygon: () => void;
  onSelectLocation: (lat: number, lng: number, label?: string) => void;
  onOpenSiteHunter: () => void;
  onMapCenterChange?: (center: { lat: number; lng: number }) => void;
  nearbyFarms?: NearbyWindFarm[];
  nearbyMeasurements?: Record<string, LiveFarmMeasurement>;
  nearbyRadiusKm?: NearbyRadiusKm;
  nearbyHasScanned?: boolean;
  nearbyLoading?: boolean;
  onNearbyRadiusChange?: (radiusKm: NearbyRadiusKm) => void;
  onMeasureNearbyFarms?: () => void;
}

export function LeafletWindMap({
  lat,
  lng,
  siteTitle,
  elevationM,
  era5,
  era5Loading,
  language,
  theme,
  candidates,
  selectionMode,
  onSelectionModeChange,
  polygonPoints,
  polygonMetrics,
  rotorDiameterM,
  onAddPolygonPoint,
  onUndoPolygonPoint,
  onClearPolygon,
  onSelectLocation,
  onOpenSiteHunter,
  onMapCenterChange,
  nearbyFarms = [],
  nearbyMeasurements = {},
  nearbyRadiusKm = 100,
  nearbyHasScanned = false,
  nearbyLoading = false,
  onNearbyRadiusChange,
  onMeasureNearbyFarms,
}: LeafletWindMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const activeMarkerRef = useRef<L.CircleMarker | null>(null);
  const candidateLayerRef = useRef<L.LayerGroup | null>(null);
  const polygonLayerRef = useRef<L.LayerGroup | null>(null);
  const nearbyFarmsLayerRef = useRef<L.LayerGroup | null>(null);
  const lastMapClickCoordsRef = useRef<{ lat: number; lng: number } | null>(null);
  const lastFittedBoundaryKeyRef = useRef<string>('');
  const [radiusBoundaryPreviewed, setRadiusBoundaryPreviewed] = useState(false);

  const onSelectRef = useRef(onSelectLocation);
  onSelectRef.current = onSelectLocation;
  const onCenterRef = useRef(onMapCenterChange);
  onCenterRef.current = onMapCenterChange;
  const selectionModeRef = useRef<MapSelectionMode>(selectionMode);
  selectionModeRef.current = selectionMode;
  const onAddPolygonRef = useRef(onAddPolygonPoint);
  onAddPolygonRef.current = onAddPolygonPoint;

  const [layerKey, setLayerKey] = useState<MapLayerKey>(theme === 'dark' ? 'koyu' : 'harita');
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [suggestions, setSuggestions] = useState<GeocodeSuggestion[]>([]);
  const [searchNote, setSearchNote] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const handleUseCurrentLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError(
        language === 'tr'
          ? 'Tarayıcınız konum servislerini (GPS) desteklemiyor.'
          : 'Your browser does not support geolocation.'
      );
      return;
    }

    setGpsLoading(true);
    setGpsError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const userLat = Number(position.coords.latitude.toFixed(4));
        const userLng = Number(position.coords.longitude.toFixed(4));
        setGpsLoading(false);
        const label =
          language === 'tr'
            ? `Mevcut Konumum (${userLat.toFixed(3)}°N, ${userLng.toFixed(3)}°E)`
            : `My Current Location (${userLat.toFixed(3)}°N, ${userLng.toFixed(3)}°E)`;
        onSelectLocation(userLat, userLng, label);
        if (mapRef.current) {
          mapRef.current.flyTo([userLat, userLng], Math.max(mapRef.current.getZoom(), 11), {
            duration: 0.8,
          });
        }
      },
      (err) => {
        setGpsLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError(
            language === 'tr'
              ? 'Konum izni reddedildi. Tarayıcı ayarlarından konum erişimine izin verin.'
              : 'Location access denied. Please allow location permission in your browser.'
          );
        } else {
          setGpsError(
            language === 'tr'
              ? 'Mevcut konum alınamadı. Koordinatları manuel girebilirsiniz.'
              : 'Could not retrieve your location. You can enter coordinates manually.'
          );
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  // Sync map style softly when theme switches between light/dark only if user is on default street/dark layer
  useEffect(() => {
    setLayerKey((prev) => {
      if (theme === 'dark' && prev === 'harita') return 'koyu';
      if (theme === 'light' && prev === 'koyu') return 'harita';
      return prev;
    });
  }, [theme]);

  // Mount Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [lat, lng],
      zoom: 10,
      zoomControl: false,
      attributionControl: true,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.scale({ position: 'bottomright', metric: true, imperial: false, maxWidth: 130 }).addTo(map);

    const tileCfg = TILE_LAYERS[layerKey];
    const tile = L.tileLayer(tileCfg.url, {
      attribution: tileCfg.attribution,
      maxZoom: 18,
      className: layerKey === 'koyu' ? 'aerovise-dark-tiles' : '',
    }).addTo(map);
    tileLayerRef.current = tile;

    candidateLayerRef.current = L.layerGroup().addTo(map);
    polygonLayerRef.current = L.layerGroup().addTo(map);
    nearbyFarmsLayerRef.current = L.layerGroup().addTo(map);

    const activePin = L.circleMarker([lat, lng], {
      radius: 10,
      color: '#ffffff',
      weight: 3,
      fillColor: '#f59e0b',
      fillOpacity: 1,
    }).addTo(map);
    activePin.bringToFront();
    activeMarkerRef.current = activePin;

    map.on('click', (ev: L.LeafletMouseEvent) => {
      const nextLat = Number(ev.latlng.lat.toFixed(5));
      const nextLng = Number(ev.latlng.lng.toFixed(5));
      if (selectionModeRef.current === 'polygon') {
        onAddPolygonRef.current({ lat: nextLat, lng: nextLng });
      } else {
        const roundedLat = Number(nextLat.toFixed(4));
        const roundedLng = Number(nextLng.toFixed(4));
        lastMapClickCoordsRef.current = { lat: roundedLat, lng: roundedLng };
        activePin.setLatLng([roundedLat, roundedLng]);
        activePin.bringToFront();
        onSelectRef.current(roundedLat, roundedLng);
      }
    });

    map.on('moveend', () => {
      const c = map.getCenter();
      onCenterRef.current?.({
        lat: Number(c.lat.toFixed(4)),
        lng: Number(c.lng.toFixed(4)),
      });
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      activeMarkerRef.current = null;
      candidateLayerRef.current = null;
      polygonLayerRef.current = null;
      nearbyFarmsLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Swap tile layer when user clicks Harita / Koyu / Uydu / Topo
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const tileCfg = TILE_LAYERS[layerKey];
    tileLayerRef.current = L.tileLayer(tileCfg.url, {
      attribution: tileCfg.attribution,
      maxZoom: 18,
      className: layerKey === 'koyu' ? 'aerovise-dark-tiles' : '',
    }).addTo(map);
  }, [layerKey]);

  // Update active pin & pan smoothly ONLY for programmatic jumps (preserve exact zoom & viewport on direct map clicks)
  useEffect(() => {
    const map = mapRef.current;
    const pin = activeMarkerRef.current;
    if (!map || !pin) return;
    pin.setLatLng([lat, lng]);
    pin.bringToFront();

    if (selectionMode === 'polygon' && polygonPoints.length > 0) {
      return;
    }

    // If coordinates came from a direct manual click on the map, keep user's exact zoom & viewport untouched
    const clicked = lastMapClickCoordsRef.current;
    if (
      clicked &&
      Math.abs(clicked.lat - lat) < 0.0005 &&
      Math.abs(clicked.lng - lng) < 0.0005
    ) {
      lastMapClickCoordsRef.current = null;
      return;
    }

    // Programmatic location change (search, GPS, manual coord input, preset): pan/jump without zooming out
    const currentBounds = map.getBounds();
    if (!currentBounds.contains([lat, lng])) {
      const currentZoom = map.getZoom();
      map.setView([lat, lng], Math.max(currentZoom, 10), { animate: true });
    } else {
      map.panTo([lat, lng], { animate: true });
    }
  }, [lat, lng, selectionMode, polygonPoints.length]);

  // Render polygon area overlay (vertices, edges, shaded parcel polygon)
  useEffect(() => {
    const group = polygonLayerRef.current;
    if (!group) return;
    group.clearLayers();

    if (polygonPoints.length === 0) return;

    const latLngs: L.LatLngExpression[] = polygonPoints.map((p) => [p.lat, p.lng]);

    if (polygonPoints.length >= 3) {
      L.polygon(latLngs, {
        color: '#08829c',
        weight: 2.5,
        fillColor: '#0e9ab3',
        fillOpacity: 0.24,
      }).addTo(group);
    } else if (polygonPoints.length === 2) {
      L.polyline(latLngs, {
        color: '#08829c',
        weight: 2.5,
        dashArray: '6, 5',
      }).addTo(group);
    }

    polygonPoints.forEach((pt, idx) => {
      const v = L.circleMarker([pt.lat, pt.lng], {
        radius: 6,
        color: '#ffffff',
        weight: 2,
        fillColor: '#073b4c',
        fillOpacity: 1,
      });
      v.bindTooltip(`#${idx + 1}`, {
        direction: 'top',
        offset: [0, -6],
      });
      v.addTo(group);
    });
  }, [polygonPoints]);

  // Render regional candidate pins on the Leaflet map
  useEffect(() => {
    const group = candidateLayerRef.current;
    if (!group) return;
    group.clearLayers();

    const escapeTooltipHtml = (str: string) =>
      str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    for (const c of candidates) {
      const isSelected = Math.hypot(c.lat - lat, c.lng - lng) < 0.015;
      if (isSelected) continue;
      const isStrong = c.fallbackWind100m >= 5.5;
      const marker = L.circleMarker([c.lat, c.lng], {
        radius: isStrong ? 6.5 : 5.5,
        color: '#0f172a',
        weight: 1.5,
        fillColor: isStrong ? '#0e9ab3' : '#64748b',
        fillOpacity: 0.85,
      });
      marker.bindTooltip(
        `<div style="font-family:DM Sans,sans-serif;font-size:12px;"><strong>${escapeTooltipHtml(c.name)}</strong><br/>${c.fallbackWind100m.toFixed(2)} m/s · ${c.elevationM} m</div>`,
        { direction: 'top', offset: [0, -6] }
      );
      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        if (selectionModeRef.current === 'polygon') {
          onAddPolygonRef.current({ lat: c.lat, lng: c.lng });
        } else {
          onSelectRef.current(c.lat, c.lng, c.name);
        }
      });
      marker.addTo(group);
    }
  }, [candidates, lat, lng]);

  // Render exact geodesic scan radius ring (50/100/250 km) or green dashed Türkiye border + operating wind farm pins
  useEffect(() => {
    const group = nearbyFarmsLayerRef.current;
    const map = mapRef.current;
    if (!group || !map) return;
    group.clearLayers();

    const showBoundary = nearbyHasScanned || radiusBoundaryPreviewed || nearbyFarms.length > 0;
    if (!showBoundary) return;

    let boundaryPolygon: L.Polygon | null = null;

    if (nearbyRadiusKm === 'all_turkey') {
      boundaryPolygon = L.polygon(TURKEY_BOUNDARY_POLYGON, {
        color: '#10b981',
        weight: 2,
        dashArray: '7, 6',
        fillColor: '#10b981',
        fillOpacity: 0.06,
        interactive: false,
      }).addTo(group);

      const labelText =
        language === 'tr'
          ? nearbyFarms.length > 0
            ? `Tüm Türkiye · ${nearbyFarms.length} Aktif RES`
            : 'Tüm Türkiye Tarama Alanı'
          : nearbyFarms.length > 0
            ? `All Türkiye · ${nearbyFarms.length} Operating Farms`
            : 'All Türkiye Scan Boundary';

      L.circleMarker([42.14, 35.05], {
        radius: 0,
        opacity: 0,
        fillOpacity: 0,
        interactive: false,
      })
        .bindTooltip(
          `<span style="font-family:JetBrains Mono,monospace;font-size:11px;font-weight:700;color:#059669;">${labelText}</span>`,
          {
            permanent: true,
            direction: 'top',
            offset: [0, -6],
            className: 'aerovise-radius-label',
          }
        )
        .addTo(group);
    } else if (typeof nearbyRadiusKm === 'number' && nearbyRadiusKm > 0) {
      const geodesicRing = buildGeodesicCirclePolygon(lat, lng, nearbyRadiusKm, 96);
      boundaryPolygon = L.polygon(geodesicRing, {
        color: '#10b981',
        weight: 2,
        dashArray: '7, 6',
        fillColor: '#10b981',
        fillOpacity: 0.06,
        interactive: false,
      }).addTo(group);

      // Draw a subtle geodesic radius spoke from center to the East edge so radius vs diameter is unmistakable
      const eastEdge = getGeodesicPointAtBearing(lat, lng, nearbyRadiusKm, 90);
      L.polyline([[lat, lng], eastEdge], {
        color: '#10b981',
        weight: 1.5,
        dashArray: '3, 5',
        opacity: 0.85,
        interactive: false,
      }).addTo(group);

      const radiusBadgeText =
        language === 'tr'
          ? `Yarıçap: ${nearbyRadiusKm} km (Çap: ${nearbyRadiusKm * 2} km)`
          : `Radius: ${nearbyRadiusKm} km (Ø ${nearbyRadiusKm * 2} km)`;

      const spokeMid = getGeodesicPointAtBearing(lat, lng, nearbyRadiusKm * 0.52, 90);
      L.circleMarker(spokeMid, {
        radius: 0,
        opacity: 0,
        fillOpacity: 0,
        interactive: false,
      })
        .bindTooltip(
          `<span style="font-family:JetBrains Mono,monospace;font-size:11px;font-weight:700;color:#059669;">${radiusBadgeText}</span>`,
          {
            permanent: true,
            direction: 'top',
            offset: [0, -6],
            className: 'aerovise-radius-label',
          }
        )
        .addTo(group);
    }

    const escapeHtml = (str: string) =>
      str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    const isDenseCountryView = nearbyFarms.length > 40;

    for (const farm of nearbyFarms) {
      const m = nearbyMeasurements[farm.id];
      const hasLive = m && m.status === 'ok';
      const fillColor = hasLive
        ? m.capacityFactorPct >= 35
          ? '#059669'
          : '#f59e0b'
        : '#08829c';

      const marker = L.circleMarker([farm.lat, farm.lng], {
        radius: isDenseCountryView ? (hasLive ? 6 : 4.2) : 7.5,
        color: '#ffffff',
        weight: isDenseCountryView ? 1.2 : 2,
        fillColor,
        fillOpacity: hasLive ? 0.95 : 0.8,
      });

      const localizedName = formatWindFarmDisplayName(farm.n, language);
      const localizedProvince = formatWindFarmProvince(farm.p, language);
      const localizedCountry = formatWindFarmCountry(farm.c, language);
      const locationSub = localizedProvince
        ? `${localizedProvince}, ${localizedCountry}`
        : localizedCountry;
      const ownerInfo = parseWindFarmOwner(farm.o, language);
      const engDetails = estimateFarmEngineeringDetails(farm.mw, hasLive ? m.livePowerMW : null);
      const turbineLine =
        language === 'tr'
          ? `~${engDetails.estimatedTurbineCount} Türbin (${engDetails.turbineClassTr})`
          : `~${engDetails.estimatedTurbineCount} Turbines (${engDetails.turbineClassEn})`;
      const ownerLine = farm.o
        ? `<br/><span style="color:#475569;font-size:11px;">${escapeHtml(ownerInfo.operator)}${ownerInfo.sharePct !== null ? ` (%${ownerInfo.sharePct})` : ''}</span>`
        : '';
      const liveLine = hasLive
        ? `<br/><span style="color:#059669;font-weight:700;">⚡ ${m.livePowerMW.toFixed(1)} MW (${m.capacityFactorPct.toFixed(0)}% CF)</span>${
            m.windSpeed100mMs !== null ? ` · 💨 ${m.windSpeed100mMs.toFixed(1)} m/s` : ''
          }`
        : '';

      marker.bindTooltip(
        `<div style="font-family:DM Sans,sans-serif;font-size:12px;line-height:1.35;"><strong>${escapeHtml(localizedName)}</strong><br/><span style="color:#64748b;">${escapeHtml(locationSub)}</span><br/>${farm.mw} MW · ${escapeHtml(turbineLine)} · ${farm.distanceKm} km${ownerLine}${liveLine}</div>`,
        { direction: 'top', offset: [0, -7] }
      );

      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        map.panTo([farm.lat, farm.lng], { animate: true });
      });

      marker.addTo(group);
    }

    // Fit map cleanly to the exact scan boundary ONLY when radius scope or a fresh scan arrives
    // (never reset zoom on direct manual map clicks or language switches)
    const boundaryKey = `${nearbyRadiusKm}:${nearbyHasScanned ? 'scanned' : 'preview'}:${nearbyFarms.length}:${nearbyFarms[0]?.id ?? ''}`;
    if (boundaryPolygon && boundaryKey !== lastFittedBoundaryKeyRef.current) {
      lastFittedBoundaryKeyRef.current = boundaryKey;
      map.fitBounds(boundaryPolygon.getBounds(), {
        padding: [36, 36],
        maxZoom: nearbyRadiusKm === 'all_turkey' ? 6 : 11,
        animate: true,
      });
    }
    activeMarkerRef.current?.bringToFront();
  }, [nearbyFarms, nearbyMeasurements, nearbyRadiusKm, nearbyHasScanned, radiusBoundaryPreviewed, lat, lng, language]);

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setSearchNote(null);

    // Support direct "lat, lng" input in search box
    const coordMatch = q.match(/^(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)$/);
    if (coordMatch) {
      const parsedLat = Number(coordMatch[1]);
      const parsedLng = Number(coordMatch[2]);
      if (parsedLat >= -85 && parsedLat <= 85 && parsedLng >= -180 && parsedLng <= 180) {
        onSelectLocation(parsedLat, parsedLng);
        setSuggestions([]);
        return;
      }
    }

    setSearching(true);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = await res.json();
        const found: GeocodeSuggestion[] = Array.isArray(data.results) ? data.results : [];
        if (found.length > 0) {
          setSuggestions(found);
          onSelectLocation(
            found[0].lat,
            found[0].lng,
            found[0].name.split(',').slice(0, 2).join(', ')
          );
          return;
        }
      }
      // Fallback: match built-in candidates
      const lower = q.toLowerCase();
      const localMatch = candidates.find((c) => c.name.toLowerCase().includes(lower));
      if (localMatch) {
        onSelectLocation(localMatch.lat, localMatch.lng, localMatch.name);
        setSuggestions([]);
      } else {
        setSearchNote(
          language === 'tr'
            ? 'Konum bulunamadı. Koordinat girebilirsiniz.'
            : 'Location not found. Try coordinates.'
        );
      }
    } catch {
      setSearchNote(
        language === 'tr' ? 'Arama servisi yanıt vermedi.' : 'Geocoding service unavailable.'
      );
    } finally {
      setSearching(false);
    }
  };

  const locale = language === 'tr' ? 'tr-TR' : 'en-US';
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  const recommendedMaxTurbines = polygonMetrics.isValidArea
    ? estimateRecommendedMaxTurbines(polygonMetrics.areaM2, rotorDiameterM)
    : 0;

  const dataSourceText = era5Loading
    ? language === 'tr'
      ? 'Canlı ERA5 / Open-Meteo verisi çekiliyor...'
      : 'Fetching live ERA5 / Open-Meteo data...'
    : era5.source === 'live_era5'
      ? `${language === 'tr' ? 'Canlı ERA5 / Open-Meteo' : 'Live ERA5 / Open-Meteo'} (${era5.hoursCount.toLocaleString(locale)} ${language === 'tr' ? 'Saat' : 'Hrs'}) (${era5.dateRange.start} → ${era5.dateRange.end})`
      : `${language === 'tr' ? 'Kalibreli ERA5 Modeli' : 'Calibrated ERA5 Model'} (8.760 ${language === 'tr' ? 'Saat' : 'Hrs'}) (${era5.dateRange.start} → ${era5.dateRange.end})`;

  return (
    <div className="space-y-2.5">
      {/* Selection Mode & Polygon Area Control Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex items-center rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-0.5"
            role="group"
            aria-label={language === 'tr' ? 'Harita seçim modu' : 'Map selection mode'}
          >
            <button
              type="button"
              onClick={() => onSelectionModeChange('point')}
              aria-pressed={selectionMode === 'point'}
              data-testid="map-mode-point-btn"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                selectionMode === 'point'
                  ? 'bg-[#08829c] text-white dark:bg-sky-400 dark:text-slate-950 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{language === 'tr' ? 'Nokta Seç' : 'Pin Point'}</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectionModeChange('polygon')}
              aria-pressed={selectionMode === 'polygon'}
              data-testid="map-mode-polygon-btn"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                selectionMode === 'polygon'
                  ? 'bg-[#08829c] text-white dark:bg-sky-400 dark:text-slate-950 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Pentagon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{language === 'tr' ? 'Alan Seç (Poligon)' : 'Select Area (Polygon)'}</span>
            </button>
          </div>
          <TermHelpButton termId="parcel_polygon" />

          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={gpsLoading}
            data-testid="map-my-location-btn"
            title={
              language === 'tr'
                ? 'Tarayıcı konum izniyle mevcut GPS konumunuza odaklanın'
                : 'Use browser GPS permission to center on your current location'
            }
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-cyan-200 dark:border-sky-800/80 bg-cyan-50/75 dark:bg-sky-950/45 hover:bg-cyan-100 dark:hover:bg-sky-900/60 text-[#08829c] dark:text-sky-300 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            {gpsLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>
              {gpsLoading
                ? language === 'tr'
                  ? 'Konum Alınıyor...'
                  : 'Locating...'
                : language === 'tr'
                  ? 'Mevcut Konumum'
                  : 'My Location'}
            </span>
          </button>

          {gpsError && (
            <span
              role="alert"
              data-testid="map-gps-error"
              className="text-[11px] font-medium text-rose-600 dark:text-rose-400"
            >
              {gpsError}
            </span>
          )}

          {selectionMode === 'polygon' && polygonPoints.length < 3 && (
            <span className="text-[11px] text-[#08829c] dark:text-sky-400 font-medium">
              {language === 'tr'
                ? `Haritada en az 3 köşe tıklayarak alan çizin (${polygonPoints.length}/3)`
                : `Click at least 3 corners on the map to draw an area (${polygonPoints.length}/3)`}
            </span>
          )}
        </div>

        {/* Polygon Undo / Clear + Live Geodesic Area Summary */}
        {polygonPoints.length > 0 && (
          <div className="flex flex-wrap items-center gap-2" data-testid="polygon-metrics-bar">
            {polygonMetrics.isValidArea && (
              <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums text-[11px] bg-cyan-50/75 dark:bg-sky-950/45 border border-cyan-200/80 dark:border-sky-800/70 rounded-lg px-2.5 py-1 text-slate-800 dark:text-sky-200">
                <span>
                  <strong>{polygonMetrics.areaM2.toLocaleString(locale)}</strong> m²
                </span>
                <span className="text-slate-400">·</span>
                <span>
                  <strong>{polygonMetrics.areaDecare.toLocaleString(locale)}</strong>{' '}
                  {language === 'tr' ? 'dönüm' : 'decare'}
                </span>
                <span className="text-slate-400">·</span>
                <span>
                  {language === 'tr' ? 'Çevre' : 'Perim'}:{' '}
                  {polygonMetrics.perimeterM.toLocaleString(locale)} m
                </span>
                {recommendedMaxTurbines > 0 && (
                  <>
                    <span className="text-slate-400">·</span>
                    <span className="text-[#08829c] dark:text-sky-300 font-semibold">
                      {language === 'tr'
                        ? `Tahmini Maks: ${recommendedMaxTurbines} türbin`
                        : `Est. Max: ${recommendedMaxTurbines} turbines`}
                    </span>
                  </>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={onUndoPolygonPoint}
              data-testid="polygon-undo-btn"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <Undo2 className="w-3 h-3" aria-hidden="true" />
              <span>{language === 'tr' ? 'Geri Al' : 'Undo'}</span>
            </button>

            <button
              type="button"
              onClick={onClearPolygon}
              data-testid="polygon-clear-btn"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 dark:border-rose-900/70 bg-rose-50/70 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/70 text-[11px] font-semibold text-rose-700 dark:text-rose-300 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" aria-hidden="true" />
              <span>{language === 'tr' ? 'Temizle' : 'Clear'}</span>
            </button>
          </div>
        )}

        {/* Global Nearby Active Wind Farms Live Radar Controls */}
        {onMeasureNearbyFarms && (
          <div className="flex flex-wrap items-center gap-1.5 lg:ml-auto">
            {onNearbyRadiusChange && (
              <div
                className="inline-flex flex-wrap items-center rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-0.5 font-mono text-[11px] max-w-full"
                role="group"
                aria-label={language === 'tr' ? 'Yakındaki santral yarıçapı' : 'Nearby wind farm radius'}
              >
                {NEARBY_RADIUS_OPTIONS.map((r) => {
                  const active = nearbyRadiusKm === r;
                  const radiusTitle =
                    r === 'all_turkey'
                      ? language === 'tr'
                        ? 'Tüm Türkiye sınırları içindeki aktif santralleri tara'
                        : 'Scan all operating farms inside Türkiye'
                      : language === 'tr'
                        ? `${r} km yarıçap (toplam ${r * 2} km çap) içindeki santralleri tara`
                        : `Scan farms within ${r} km radius (${r * 2} km diameter)`;
                  return (
                    <button
                      key={String(r)}
                      type="button"
                      title={radiusTitle}
                      onClick={() => {
                        setRadiusBoundaryPreviewed(true);
                        onNearbyRadiusChange(r);
                      }}
                      aria-pressed={active}
                      data-testid={`map-radius-${r}-btn`}
                      className={`px-2 py-1 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-slate-950 shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {formatScanRadiusLabel(r, language)}
                    </button>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={onMeasureNearbyFarms}
              disabled={nearbyLoading}
              data-testid="map-measure-nearby-btn"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-65 dark:bg-emerald-400 dark:hover:bg-emerald-300 text-white dark:text-slate-950 text-xs font-semibold transition-colors shadow-xs cursor-pointer disabled:cursor-wait whitespace-nowrap"
            >
              {nearbyLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Activity className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>
                {nearbyLoading
                  ? language === 'tr'
                    ? 'Ölçülüyor...'
                    : 'Measuring...'
                  : language === 'tr'
                    ? 'Yakındaki Santralleri Canlı Ölç'
                    : 'Measure Nearby Farms Live'}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Main Leaflet Map Container */}
      <div
        className={`relative isolate w-full h-[380px] sm:h-[460px] lg:h-[520px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#091526] shadow-sm ${
          selectionMode === 'polygon' ? 'cursor-crosshair' : ''
        }`}
        data-testid="leaflet-wind-map"
      >
        <div
          ref={containerRef}
          className={`w-full h-full ${selectionMode === 'polygon' ? '!cursor-crosshair' : ''}`}
        />

        {/* Top overlay controls bar */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 sm:top-3 sm:left-3 sm:right-3 z-[400] flex flex-wrap items-start justify-between gap-1.5 sm:gap-2">
          {/* Search input */}
          <div className="pointer-events-auto relative w-full sm:w-[270px] lg:w-[290px]">
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center gap-1.5 rounded-xl bg-white/95 dark:bg-[#0d192b]/95 border border-slate-200/90 dark:border-slate-700/80 shadow-md px-2.5 py-1.5 backdrop-blur-md"
            >
              <Search className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (!e.target.value.trim()) setSuggestions([]);
                }}
                aria-label={
                  language === 'tr'
                    ? 'Şehir, ilçe veya koordinat ara'
                    : 'Search city, district or coordinates'
                }
                placeholder={
                  language === 'tr'
                    ? 'Şehir, ilçe veya koordinat ara...'
                    : 'Search city, district or coordinates...'
                }
                className="flex-1 min-w-0 bg-transparent text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={searching}
                className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 text-xs font-semibold transition-colors shrink-0 cursor-pointer"
              >
                {searching ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : language === 'tr' ? (
                  'Ara'
                ) : (
                  'Go'
                )}
              </button>
            </form>

            {searchNote && (
              <p className="mt-1 px-2.5 py-1 rounded-lg bg-white/95 dark:bg-[#0d192b]/95 text-[11px] text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 shadow-sm">
                {searchNote}
              </p>
            )}

            {suggestions.length > 1 && (
              <div className="mt-1 rounded-xl bg-white/98 dark:bg-[#0d192b]/98 border border-slate-200 dark:border-slate-700 shadow-lg overflow-hidden">
                {suggestions.slice(0, 4).map((s, idx) => (
                  <button
                    key={`${s.lat}-${s.lng}-${idx}`}
                    type="button"
                    onClick={() => {
                      onSelectLocation(s.lat, s.lng, s.name.split(',').slice(0, 2).join(', '));
                      setSuggestions([]);
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border-b last:border-b-0 border-slate-100 dark:border-slate-800 truncate cursor-pointer"
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Center Site Hunter action */}
          <button
            type="button"
            onClick={onOpenSiteHunter}
            className="pointer-events-auto inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-[#073b4c] hover:bg-[#052c39] dark:bg-slate-900/95 dark:hover:bg-slate-800 text-white border border-white/15 dark:border-sky-400/35 shadow-md text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Radar className="w-3.5 h-3.5 text-[#38d9f0] dark:text-sky-400 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">
              {language === 'tr' ? 'Bölgedeki En İyi Noktayı Tara' : 'Scan Best Site in Region'}
            </span>
            <span className="sm:hidden">
              {language === 'tr' ? 'En İyi Nokta' : 'Best Site'}
            </span>
          </button>

          {/* Right tile layer switcher */}
          <div
            className="pointer-events-auto inline-flex items-center gap-0.5 rounded-xl bg-white/95 dark:bg-[#0d192b]/95 border border-slate-200/90 dark:border-slate-700/80 shadow-md p-0.5 sm:p-1 backdrop-blur-md"
            role="group"
            aria-label={language === 'tr' ? 'Harita katmanı' : 'Map layer'}
          >
            <Layers className="w-3.5 h-3.5 text-slate-400 mx-1.5 hidden sm:block" aria-hidden="true" />
            {(Object.keys(TILE_LAYERS) as MapLayerKey[]).map((key) => {
              const active = layerKey === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setLayerKey(key)}
                  aria-pressed={active}
                  className={`px-2 sm:px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#08829c] text-white dark:bg-sky-400 dark:text-slate-950'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {language === 'tr' ? TILE_LAYERS[key].labelTr : TILE_LAYERS[key].labelEn}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom-left live location & ERA5 telemetry card */}
        <div className="pointer-events-auto absolute bottom-2.5 left-2.5 right-12 sm:bottom-3 sm:left-3 sm:right-auto max-w-[560px] z-[400] rounded-xl bg-white/95 dark:bg-[#0d192b]/95 border border-slate-200/90 dark:border-slate-700/80 shadow-md px-3 py-2 sm:px-3.5 sm:py-2.5 backdrop-blur-md">
          <div className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold text-slate-900 dark:text-white">
            <Compass className="w-3.5 h-3.5 text-[#08829c] dark:text-sky-400 shrink-0" aria-hidden="true" />
            <span className="truncate">{siteTitle}</span>
            {polygonMetrics.isValidArea && (
              <span className="ml-auto font-mono text-[10px] font-semibold text-[#08829c] dark:text-sky-300 shrink-0">
                {polygonMetrics.areaDecare.toLocaleString(locale)}{' '}
                {language === 'tr' ? 'dönüm' : 'decare'}
              </span>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] sm:text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300">
            <span>
              {Math.abs(lat).toFixed(3)}°{latDir}, {Math.abs(lng).toFixed(3)}°{lngDir}
            </span>
            <span className="text-slate-300 dark:text-slate-600">·</span>
            <span>
              {language === 'tr' ? 'Rakım' : 'Elev'}: {elevationM} m
            </span>
            <span className="hidden sm:inline text-slate-300 dark:text-slate-600">·</span>
            <span className="hidden sm:inline-flex text-[#08829c] dark:text-sky-400 font-medium items-center gap-1">
              {era5Loading && <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />}
              <span>{dataSourceText}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
