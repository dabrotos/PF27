import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {Crosshair, Layers, Map as MapIcon} from 'lucide-react';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {useLanguage} from '../i18n/LanguageContext';
import {
  buildNavigatorLinks,
  getCurrentUserCoords,
  triggerAnchorNavigation,
} from '../lib/navigation';
import type {EventItem} from '../types';

interface YandexCityMapProps {
  events: EventItem[];
  hoveredEventId: number | null;
  onHoverEvent: (ev: EventItem | null) => void;
  onSelectEvent: (eventId: number) => void;
  isDark: boolean;
}

interface CityMarkerGroup {
  key: string;
  cityName: string;
  lat: number;
  lng: number;
  events: EventItem[];
}

function createCityPinIcon(plannedCount: number, active: boolean): L.DivIcon {
  const baseSize = plannedCount >= 10 ? 40 : plannedCount > 1 ? 34 : 30;
  const size = active ? baseSize + 5 : baseSize;
  const ringClass = active
    ? 'scale-110 ring-4 ring-[#FF5F00]/35 bg-[#FF5F00] text-[#111214] border-white'
    : 'bg-[#FF5F00] text-[#111214] border-white/90 hover:scale-105';

  return L.divIcon({
    className: 'yandex-placefest-pin',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -(size / 2 + 4)],
    html: `<div class="flex h-full w-full items-center justify-center rounded-full border-2 font-mono text-xs font-extrabold shadow-lg transition-transform ${ringClass}">${plannedCount}</div>`,
  });
}

export const YandexCityMap: React.FC<YandexCityMapProps> = ({
  events,
  hoveredEventId,
  onHoverEvent,
  onSelectEvent,
  isDark,
}) => {
  const {lang, t, formatDate, getFormatLabel, getCityName} = useLanguage();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayersRef = useRef<L.TileLayer[]>([]);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const markersByCityRef = useRef<
    Map<string, {marker: L.Marker; count: number; eventIds: Set<number>}>
  >(new Map());
  const onHoverRef = useRef(onHoverEvent);
  const onSelectRef = useRef(onSelectEvent);

  const [layerMode, setLayerMode] = useState<'scheme' | 'hybrid'>('scheme');

  useEffect(() => {
    onHoverRef.current = onHoverEvent;
    onSelectRef.current = onSelectEvent;
  }, [onHoverEvent, onSelectEvent]);

  // Group events by city so each city displays the count of planned competitions
  const cityGroups = useMemo<CityMarkerGroup[]>(() => {
    const groups = new Map<string, CityMarkerGroup>();
    for (const ev of events) {
      const baseLat = Number(ev.lat);
      const baseLng = Number(ev.lng);
      const valid = Number.isFinite(baseLat) && Number.isFinite(baseLng);
      const lat = valid ? baseLat : 55.7558;
      const lng = valid ? baseLng : 37.6173;
      const cityName = getCityName(ev);
      const key = ev.city_id
        ? `city:${ev.city_id}`
        : `coord:${cityName.toLowerCase()}:${lat.toFixed(3)},${lng.toFixed(3)}`;

      const existing = groups.get(key);
      if (existing) {
        existing.events.push(ev);
      } else {
        groups.set(key, {
          key,
          cityName,
          lat,
          lng,
          events: [ev],
        });
      }
    }
    return Array.from(groups.values());
  }, [events, getCityName]);

  // Initialize Leaflet map with Yandex EPSG:3395 CRS
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      crs: L.CRS.EPSG3395,
      center: [55.7558, 37.6173],
      zoom: 4,
      minZoom: 2,
      maxZoom: 18,
      zoomControl: true,
      attributionControl: true,
    });

    map.attributionControl.setPrefix('');
    const markersLayer = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = markersLayer;

    const ro = new ResizeObserver(() => {
      map.invalidateSize({animate: false});
    });
    ro.observe(el);

    const timer = window.setTimeout(() => {
      map.invalidateSize({animate: false});
    }, 120);

    return () => {
      window.clearTimeout(timer);
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      tileLayersRef.current = [];
      markersByCityRef.current.clear();
    };
  }, []);

  // Sync Yandex Map tile layers when language or layerMode changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    for (const layer of tileLayersRef.current) {
      map.removeLayer(layer);
    }
    tileLayersRef.current = [];

    const yandexLang = lang === 'en' ? 'en_US' : 'ru_RU';
    const attribution = lang === 'en' ? '© Yandex Maps' : '© Яндекс Карты';

    if (layerMode === 'scheme') {
      const schemeLayer = L.tileLayer(
        `/api/v1/map/yandex-tile?l=map&x={x}&y={y}&z={z}&lang=${yandexLang}`,
        {
          minZoom: 2,
          maxZoom: 18,
          attribution,
        },
      ).addTo(map);
      tileLayersRef.current.push(schemeLayer);
    } else {
      const satLayer = L.tileLayer(
        `/api/v1/map/yandex-tile?l=sat&x={x}&y={y}&z={z}&lang=${yandexLang}`,
        {
          minZoom: 2,
          maxZoom: 18,
          attribution,
        },
      ).addTo(map);
      const sklLayer = L.tileLayer(
        `/api/v1/map/yandex-tile?l=skl&x={x}&y={y}&z={z}&lang=${yandexLang}`,
        {
          minZoom: 2,
          maxZoom: 18,
        },
      ).addTo(map);
      tileLayersRef.current.push(satLayer, sklLayer);
    }
  }, [lang, layerMode]);

  const fitAllCities = () => {
    const map = mapRef.current;
    if (!map || cityGroups.length === 0) return;
    if (cityGroups.length === 1) {
      map.setView([cityGroups[0].lat, cityGroups[0].lng], 10, {
        animate: true,
      });
      return;
    }
    const bounds = L.latLngBounds(
      cityGroups.map((g) => [g.lat, g.lng] as [number, number]),
    );
    map.fitBounds(bounds, {padding: [42, 42], maxZoom: 12, animate: true});
  };

  // Sync city markers whenever filtered events or language changes
  useEffect(() => {
    const map = mapRef.current;
    const markersLayer = markersLayerRef.current;
    if (!map || !markersLayer) return;

    markersLayer.clearLayers();
    markersByCityRef.current.clear();

    for (const group of cityGroups) {
      const count = group.events.length;
      const eventIds = new Set(group.events.map((e) => e.id));
      const isActive = hoveredEventId !== null && eventIds.has(hoveredEventId);

      const marker = L.marker([group.lat, group.lng], {
        icon: createCityPinIcon(count, isActive),
      });

      // Safe DOM-built popup content showing planned events count and list
      const popupRoot = document.createElement('div');
      popupRoot.className = 'p-3.5 space-y-2.5';

      const headerRow = document.createElement('div');
      headerRow.className = 'border-b border-black/10 pb-2';

      const cityTitle = document.createElement('div');
      cityTitle.className = 'text-sm font-bold leading-snug';
      cityTitle.textContent = group.cityName;
      headerRow.appendChild(cityTitle);

      const countMeta = document.createElement('div');
      countMeta.className = 'text-[11px] font-semibold text-[#FF5F00] mt-0.5';
      countMeta.textContent = `${t.catalog.mapPlannedPrefix} ${count}`;
      headerRow.appendChild(countMeta);
      popupRoot.appendChild(headerRow);

      const listWrap = document.createElement('div');
      listWrap.className = 'max-h-56 overflow-y-auto space-y-2 pr-0.5';

      for (const ev of group.events) {
        const card = document.createElement('div');
        card.className = 'rounded-xl border border-black/10 p-2 space-y-1';

        const meta = document.createElement('div');
        meta.className = 'text-[10px] font-medium opacity-75';
        meta.textContent = `${getFormatLabel(ev.format)} · ${formatDate(ev.start_date)}`;
        card.appendChild(meta);

        const title = document.createElement('div');
        title.className = 'text-xs font-bold leading-snug';
        title.textContent = ev.title;
        card.appendChild(title);

        if (ev.venue_address) {
          const addr = document.createElement('div');
          addr.className = 'text-[10px] opacity-75 leading-snug';
          addr.textContent = ev.venue_address;
          card.appendChild(addr);
        }

        const btnRow = document.createElement('div');
        btnRow.className = 'mt-1.5 flex items-center gap-1.5';

        const openBtn = document.createElement('button');
        openBtn.type = 'button';
        openBtn.className =
          'flex-1 rounded-xl bg-[#FF5F00] px-2.5 py-1.5 text-[11px] font-bold text-[#111214] cursor-pointer hover:opacity-90 transition-opacity';
        openBtn.textContent = t.catalog.mapOpenEvent;
        openBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          onSelectRef.current(ev.id);
        });
        btnRow.appendChild(openBtn);

        const routeBtn = document.createElement('button');
        routeBtn.type = 'button';
        routeBtn.className =
          'rounded-xl border border-black/15 px-2.5 py-1.5 text-[11px] font-bold cursor-pointer hover:border-[#FF5F00] transition-colors';
        routeBtn.textContent = t.catalog.mapBuildRoute;
        routeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const tLat = Number(ev.venue_lat ?? ev.lat);
          const tLng = Number(ev.venue_lng ?? ev.lng);
          if (!Number.isFinite(tLat) || !Number.isFinite(tLng)) return;
          void getCurrentUserCoords(2500).then((coords) => {
            const links = buildNavigatorLinks({
              lat: tLat,
              lng: tLng,
              address: ev.venue_address || group.cityName,
              title: ev.title,
              fromCoords: coords,
            });
            triggerAnchorNavigation(links.primaryUrl);
          });
        });
        btnRow.appendChild(routeBtn);

        card.appendChild(btnRow);

        listWrap.appendChild(card);
      }

      popupRoot.appendChild(listWrap);

      marker.bindPopup(popupRoot, {closeButton: true, maxWidth: 280});
      marker.on('mouseover', () => onHoverRef.current(group.events[0] ?? null));
      marker.on('mouseout', () => onHoverRef.current(null));
      marker.on('click', () => onHoverRef.current(group.events[0] ?? null));

      marker.addTo(markersLayer);
      markersByCityRef.current.set(group.key, {marker, count, eventIds});
    }

    if (cityGroups.length === 1) {
      map.setView([cityGroups[0].lat, cityGroups[0].lng], 10);
    } else if (cityGroups.length > 1) {
      const bounds = L.latLngBounds(
        cityGroups.map((g) => [g.lat, g.lng] as [number, number]),
      );
      map.fitBounds(bounds, {padding: [42, 42], maxZoom: 12});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cityGroups, lang]);

  // Highlight hovered city marker when a list item or map pin is hovered
  useEffect(() => {
    for (const entry of markersByCityRef.current.values()) {
      const isHovered = hoveredEventId !== null && entry.eventIds.has(hoveredEventId);
      entry.marker.setIcon(createCityPinIcon(entry.count, isHovered));
      entry.marker.setZIndexOffset(isHovered ? 1000 : 0);
    }
  }, [hoveredEventId]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center rounded-full border border-slate-900/12 dark:border-white/20 bg-white/55 dark:bg-white/10 p-0.5">
          <button
            type="button"
            onClick={() => setLayerMode('scheme')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              layerMode === 'scheme'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            {t.catalog.mapScheme}
          </button>
          <button
            type="button"
            onClick={() => setLayerMode('hybrid')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              layerMode === 'hybrid'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            {t.catalog.mapHybrid}
          </button>
        </div>

        <button
          type="button"
          onClick={fitAllCities}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-900/12 dark:border-white/20 bg-white/55 dark:bg-white/10 px-3 py-1 text-xs font-semibold text-foreground hover:border-brand transition-colors cursor-pointer"
        >
          <Crosshair className="h-3.5 w-3.5 text-brand" />
          {t.catalog.mapFitAll}
        </button>
      </div>

      <div
        className={`yandex-map-host relative h-[360px] sm:h-[440px] lg:h-[500px] w-full overflow-hidden rounded-[20px] border border-white/50 dark:border-white/20 ${
          isDark && layerMode === 'scheme' ? 'yandex-dark-tiles' : ''
        }`}
      >
        <div ref={containerRef} className="h-full w-full" />
      </div>
    </div>
  );
};
