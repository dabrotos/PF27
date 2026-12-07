import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {Crosshair, Layers, Map as MapIcon} from 'lucide-react';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {useLanguage} from '../i18n/LanguageContext';
import type {EventItem} from '../types';

interface YandexCityMapProps {
  events: EventItem[];
  hoveredEventId: number | null;
  onHoverEvent: (ev: EventItem | null) => void;
  onSelectEvent: (eventId: number) => void;
  isDark: boolean;
}

function createPinIcon(index: number, active: boolean): L.DivIcon {
  const num = String(index + 1).padStart(2, '0');
  const size = active ? 36 : 30;
  const ringClass = active
    ? 'scale-110 ring-4 ring-[#FF5F00]/35 bg-[#FF5F00] text-[#111214] border-white'
    : 'bg-[#FF5F00] text-[#111214] border-white/90 hover:scale-105';

  return L.divIcon({
    className: 'yandex-placefest-pin',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -(size / 2 + 4)],
    html: `<div class="flex h-full w-full items-center justify-center rounded-full border-2 font-mono text-[11px] font-extrabold shadow-lg transition-transform ${ringClass}">${num}</div>`,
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
  const markersByIdRef = useRef<Map<number, {marker: L.Marker; index: number}>>(new Map());
  const onHoverRef = useRef(onHoverEvent);
  const onSelectRef = useRef(onSelectEvent);

  const [layerMode, setLayerMode] = useState<'scheme' | 'hybrid'>('scheme');

  useEffect(() => {
    onHoverRef.current = onHoverEvent;
    onSelectRef.current = onSelectEvent;
  }, [onHoverEvent, onSelectEvent]);

  // Compute slightly separated positions when multiple events share identical city coordinates
  const positionedEvents = useMemo(() => {
    const coordCount = new Map<string, number>();
    return events.map((ev, index) => {
      const baseLat = Number(ev.lat);
      const baseLng = Number(ev.lng);
      const valid = Number.isFinite(baseLat) && Number.isFinite(baseLng);
      const lat = valid ? baseLat : 55.7558;
      const lng = valid ? baseLng : 37.6173;
      const key = `${lat.toFixed(4)},${lng.toFixed(4)}`;
      const dupIndex = coordCount.get(key) ?? 0;
      coordCount.set(key, dupIndex + 1);
      if (dupIndex === 0) {
        return {ev, index, lat, lng};
      }
      const angle = (dupIndex * 137.5 * Math.PI) / 180;
      const radius = 0.015 * Math.ceil(dupIndex / 2);
      return {
        ev,
        index,
        lat: lat + Math.sin(angle) * radius * 0.65,
        lng: lng + Math.cos(angle) * radius,
      };
    });
  }, [events]);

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
      markersByIdRef.current.clear();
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
    const attribution =
      lang === 'en' ? '© Yandex Maps' : '© Яндекс Карты';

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

  const fitAllEvents = () => {
    const map = mapRef.current;
    if (!map || positionedEvents.length === 0) return;
    if (positionedEvents.length === 1) {
      map.setView([positionedEvents[0].lat, positionedEvents[0].lng], 10, {
        animate: true,
      });
      return;
    }
    const bounds = L.latLngBounds(
      positionedEvents.map((p) => [p.lat, p.lng] as [number, number]),
    );
    map.fitBounds(bounds, {padding: [42, 42], maxZoom: 12, animate: true});
  };

  // Sync markers whenever filtered events or language changes
  useEffect(() => {
    const map = mapRef.current;
    const markersLayer = markersLayerRef.current;
    if (!map || !markersLayer) return;

    markersLayer.clearLayers();
    markersByIdRef.current.clear();

    for (const item of positionedEvents) {
      const {ev, index, lat, lng} = item;
      const marker = L.marker([lat, lng], {
        icon: createPinIcon(index, hoveredEventId === ev.id),
      });

      // Safe DOM-built popup content (no raw HTML string interpolation)
      const popupRoot = document.createElement('div');
      popupRoot.className = 'p-3.5 space-y-2';

      const meta = document.createElement('div');
      meta.className = 'text-[11px] font-medium opacity-75';
      meta.textContent = `${getCityName(ev)} · ${getFormatLabel(ev.format)}`;
      popupRoot.appendChild(meta);

      const title = document.createElement('div');
      title.className = 'text-xs font-bold leading-snug';
      title.textContent = ev.title;
      popupRoot.appendChild(title);

      const dateRow = document.createElement('div');
      dateRow.className = 'font-mono text-[11px] text-[#FF5F00] font-semibold';
      dateRow.textContent = formatDate(ev.start_date);
      popupRoot.appendChild(dateRow);

      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className =
        'mt-1 w-full rounded-xl bg-[#FF5F00] px-3 py-1.5 text-xs font-bold text-[#111214] cursor-pointer hover:opacity-90 transition-opacity';
      openBtn.textContent = t.catalog.mapOpenEvent;
      openBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        onSelectRef.current(ev.id);
      });
      popupRoot.appendChild(openBtn);

      marker.bindPopup(popupRoot, {closeButton: true, maxWidth: 260});
      marker.on('mouseover', () => onHoverRef.current(ev));
      marker.on('mouseout', () => onHoverRef.current(null));
      marker.on('click', () => onHoverRef.current(ev));

      marker.addTo(markersLayer);
      markersByIdRef.current.set(ev.id, {marker, index});
    }

    if (positionedEvents.length === 1) {
      map.setView([positionedEvents[0].lat, positionedEvents[0].lng], 10);
    } else if (positionedEvents.length > 1) {
      const bounds = L.latLngBounds(
        positionedEvents.map((p) => [p.lat, p.lng] as [number, number]),
      );
      map.fitBounds(bounds, {padding: [42, 42], maxZoom: 12});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [positionedEvents, lang]);

  // Highlight hovered marker when list item or map pin is hovered
  useEffect(() => {
    for (const [id, entry] of markersByIdRef.current.entries()) {
      const isHovered = id === hoveredEventId;
      entry.marker.setIcon(createPinIcon(entry.index, isHovered));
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
          onClick={fitAllEvents}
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
