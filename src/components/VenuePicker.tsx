import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {Crosshair, Layers, Loader2, Map as MapIcon, MapPin, RotateCcw, Search, X} from 'lucide-react';
import React, {useEffect, useRef, useState} from 'react';
import {useLanguage} from '../i18n/LanguageContext';
import {apiRequest} from '../lib/api';
import {Input} from './ui/input';

export interface VenuePickerValue {
  address: string;
  lat: number | null;
  lng: number | null;
}

interface AddressCandidate {
  address: string;
  subtitle: string;
  lat: number;
  lng: number;
}

interface VenuePickerProps {
  address: string;
  lat: number | null;
  lng: number | null;
  fallbackLat: number;
  fallbackLng: number;
  cityName?: string;
  onChange: (next: VenuePickerValue) => void;
}

function createVenuePinIcon(): L.DivIcon {
  return L.divIcon({
    className: 'yandex-placefest-venue-pin',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    html: `<div class="flex h-full w-full items-center justify-center rounded-full border-2 border-white bg-[#FF5F00] text-[#111214] shadow-lg ring-4 ring-[#FF5F00]/30"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg></div>`,
  });
}

export const VenuePicker: React.FC<VenuePickerProps> = ({
  address,
  lat,
  lng,
  fallbackLat,
  fallbackLng,
  cityName,
  onChange,
}) => {
  const {lang, t} = useLanguage();

  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' &&
    document.documentElement.classList.contains('dark'),
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const obs = new MutationObserver(() => {
      setIsDark(root.classList.contains('dark'));
    });
    obs.observe(root, {attributes: true, attributeFilter: ['class']});
    return () => obs.disconnect();
  }, []);

  const [layerMode, setLayerMode] = useState<'scheme' | 'hybrid'>('scheme');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [reversing, setReversing] = useState(false);
  const [suggestions, setSuggestions] = useState<AddressCandidate[]>([]);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const mapHostRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayersRef = useRef<L.TileLayer[]>([]);
  const markerRef = useRef<L.Marker | null>(null);

  const onChangeRef = useRef(onChange);
  const addressRef = useRef(address);
  const langRef = useRef(lang);
  const searchTimeoutRef = useRef<number | null>(null);
  const skipSearchForValueRef = useRef<string | null>(null);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    addressRef.current = address;
  }, [address]);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  useEffect(() => {
    const handleOutside = (ev: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(ev.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const reverseLookupPoint = async (nextLat: number, nextLng: number) => {
    const roundedLat = Number(nextLat.toFixed(6));
    const roundedLng = Number(nextLng.toFixed(6));

    onChangeRef.current({
      address: addressRef.current,
      lat: roundedLat,
      lng: roundedLng,
    });

    setReversing(true);
    try {
      const res = await apiRequest<{address: string | null; lat: number; lng: number}>(
        `/geo/reverse?lat=${roundedLat}&lng=${roundedLng}&lang=${langRef.current}`,
      );
      if (res.address) {
        skipSearchForValueRef.current = res.address;
        onChangeRef.current({
          address: res.address,
          lat: roundedLat,
          lng: roundedLng,
        });
      }
    } catch {
      // Keep coordinates pinned even if reverse geocoder is unreachable
    } finally {
      setReversing(false);
    }
  };

  // Initialize interactive Leaflet Yandex EPSG:3395 map
  useEffect(() => {
    const el = mapHostRef.current;
    if (!el || mapRef.current) return;

    const hasPin = lat !== null && lng !== null && Number.isFinite(lat) && Number.isFinite(lng);
    const startLat = hasPin ? Number(lat) : Number.isFinite(fallbackLat) ? fallbackLat : 55.7558;
    const startLng = hasPin ? Number(lng) : Number.isFinite(fallbackLng) ? fallbackLng : 37.6173;

    const map = L.map(el, {
      crs: L.CRS.EPSG3395,
      center: [startLat, startLng],
      zoom: hasPin ? 15 : 12,
      minZoom: 2,
      maxZoom: 18,
      zoomControl: true,
      attributionControl: true,
    });
    map.attributionControl.setPrefix('');
    mapRef.current = map;

    map.on('click', (e: L.LeafletMouseEvent) => {
      setDropdownOpen(false);
      void reverseLookupPoint(e.latlng.lat, e.latlng.lng);
    });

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
      markerRef.current = null;
      tileLayersRef.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync Yandex tile layers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    for (const lyr of tileLayersRef.current) {
      map.removeLayer(lyr);
    }
    tileLayersRef.current = [];

    const yandexLang = lang === 'en' ? 'en_US' : 'ru_RU';
    const attribution = lang === 'en' ? '© Yandex Maps' : '© Яндекс Карты';

    if (layerMode === 'scheme') {
      const scheme = L.tileLayer(
        `/api/v1/map/yandex-tile?l=map&x={x}&y={y}&z={z}&lang=${yandexLang}`,
        {minZoom: 2, maxZoom: 18, attribution},
      ).addTo(map);
      tileLayersRef.current.push(scheme);
    } else {
      const sat = L.tileLayer(
        `/api/v1/map/yandex-tile?l=sat&x={x}&y={y}&z={z}&lang=${yandexLang}`,
        {minZoom: 2, maxZoom: 18, attribution},
      ).addTo(map);
      const skl = L.tileLayer(
        `/api/v1/map/yandex-tile?l=skl&x={x}&y={y}&z={z}&lang=${yandexLang}`,
        {minZoom: 2, maxZoom: 18},
      ).addTo(map);
      tileLayersRef.current.push(sat, skl);
    }
  }, [lang, layerMode]);

  // Sync draggable marker with lat/lng props
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const hasPin = lat !== null && lng !== null && Number.isFinite(lat) && Number.isFinite(lng);
    if (!hasPin) {
      if (markerRef.current) {
        map.removeLayer(markerRef.current);
        markerRef.current = null;
      }
      return;
    }

    const pos: [number, number] = [Number(lat), Number(lng)];
    if (!markerRef.current) {
      const marker = L.marker(pos, {
        icon: createVenuePinIcon(),
        draggable: true,
      }).addTo(map);

      marker.on('dragend', () => {
        const ll = marker.getLatLng();
        void reverseLookupPoint(ll.lat, ll.lng);
      });
      markerRef.current = marker;
      map.setView(pos, Math.max(map.getZoom(), 14), {animate: true});
    } else {
      const curr = markerRef.current.getLatLng();
      if (Math.abs(curr.lat - pos[0]) > 1e-6 || Math.abs(curr.lng - pos[1]) > 1e-6) {
        markerRef.current.setLatLng(pos);
        map.panTo(pos, {animate: true});
      }
    }
  }, [lat, lng]);

  // When selected city changes and no exact venue pin is placed, re-center map on city
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (lat !== null && lng !== null) return;
    if (Number.isFinite(fallbackLat) && Number.isFinite(fallbackLng)) {
      map.setView([fallbackLat, fallbackLng], 12, {animate: true});
    }
  }, [fallbackLat, fallbackLng, lat, lng]);

  // Debounced forward geocoding when typing address
  const handleAddressInput = (nextVal: string) => {
    onChange({address: nextVal, lat, lng});

    if (skipSearchForValueRef.current === nextVal) {
      skipSearchForValueRef.current = null;
      return;
    }

    if (searchTimeoutRef.current) {
      window.clearTimeout(searchTimeoutRef.current);
    }

    const trimmed = nextVal.trim();
    if (trimmed.length < 3) {
      setSuggestions([]);
      setSearching(false);
      return;
    }

    setDropdownOpen(true);
    setSearching(true);
    searchTimeoutRef.current = window.setTimeout(async () => {
      try {
        const queryWithCity =
          cityName && !trimmed.toLowerCase().includes(cityName.toLowerCase())
            ? `${cityName}, ${trimmed}`
            : trimmed;
        const params = new URLSearchParams({
          q: queryWithCity,
          lang,
        });
        if (Number.isFinite(fallbackLat) && Number.isFinite(fallbackLng)) {
          params.set('lat', String(fallbackLat));
          params.set('lng', String(fallbackLng));
        }
        const res = await apiRequest<{items: AddressCandidate[]}>(
          `/geo/address-search?${params.toString()}`,
        );
        setSuggestions(res.items || []);
      } catch {
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 320);
  };

  const handleSelectSuggestion = (item: AddressCandidate) => {
    skipSearchForValueRef.current = item.address;
    setDropdownOpen(false);
    setSuggestions([]);
    onChange({
      address: item.address,
      lat: item.lat,
      lng: item.lng,
    });
    if (mapRef.current) {
      mapRef.current.setView([item.lat, item.lng], 15, {animate: true});
    }
  };

  const handleClearVenue = () => {
    setSuggestions([]);
    setDropdownOpen(false);
    onChange({address: '', lat: null, lng: null});
    if (mapRef.current && Number.isFinite(fallbackLat) && Number.isFinite(fallbackLng)) {
      mapRef.current.setView([fallbackLat, fallbackLng], 12, {animate: true});
    }
  };

  const handleCenterCity = () => {
    if (mapRef.current && Number.isFinite(fallbackLat) && Number.isFinite(fallbackLng)) {
      mapRef.current.setView([fallbackLat, fallbackLng], 12, {animate: true});
    }
  };

  const hasPinnedCoords = lat !== null && lng !== null && Number.isFinite(lat) && Number.isFinite(lng);

  return (
    <div ref={wrapperRef} className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-xs font-semibold text-foreground/85">
          {t.organizer.venueSectionLabel}
        </label>
        {hasPinnedCoords && (
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-brand tabular-nums">
            <MapPin className="h-3 w-3" />
            {Number(lat).toFixed(5)}, {Number(lng).toFixed(5)}
          </span>
        )}
      </div>

      {/* Address input + autocomplete */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="text"
          value={address}
          onChange={(e) => handleAddressInput(e.target.value)}
          onFocus={() => {
            if (suggestions.length > 0) setDropdownOpen(true);
          }}
          placeholder={t.organizer.venueAddressPlaceholder}
          className="pl-10 pr-16"
        />
        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {(reversing || searching) && (
            <Loader2 className="h-4 w-4 animate-spin text-brand" />
          )}
          {(address || hasPinnedCoords) && (
            <button
              type="button"
              onClick={handleClearVenue}
              aria-label={t.organizer.venueClearBtn}
              title={t.organizer.venueClearBtn}
              className="rounded-full p-1 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {dropdownOpen && (searching || suggestions.length > 0 || address.trim().length >= 3) && (
          <div className="absolute left-0 right-0 z-[1100] mt-1.5 max-h-60 overflow-y-auto rounded-[18px] border border-white/70 dark:border-white/20 bg-white/95 dark:bg-[#191a1e]/95 p-1.5 shadow-xl backdrop-blur-2xl">
            {searching ? (
              <div className="flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-brand" />
                {t.organizer.venueSearchingAddress}
              </div>
            ) : suggestions.length === 0 ? (
              <div className="px-3 py-2 text-xs text-muted-foreground">
                {t.organizer.venueNoResults}
              </div>
            ) : (
              suggestions.map((item, idx) => (
                <button
                  key={`${item.lat},${item.lng}-${idx}`}
                  type="button"
                  onClick={() => handleSelectSuggestion(item)}
                  className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left text-xs transition-colors hover:bg-primary/12 cursor-pointer"
                >
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-foreground truncate">
                      {item.address}
                    </div>
                    {item.subtitle && item.subtitle !== item.address && (
                      <div className="mt-0.5 text-[11px] text-muted-foreground truncate">
                        {item.subtitle}
                      </div>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Interactive Yandex Map for point selection */}
      <div className="rounded-[20px] border border-slate-900/12 dark:border-white/20 bg-white/40 dark:bg-white/8 p-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center rounded-full border border-slate-900/12 dark:border-white/20 bg-white/60 dark:bg-white/10 p-0.5">
            <button
              type="button"
              onClick={() => setLayerMode('scheme')}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                layerMode === 'scheme'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <MapIcon className="h-3 w-3" />
              {t.catalog.mapScheme}
            </button>
            <button
              type="button"
              onClick={() => setLayerMode('hybrid')}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                layerMode === 'hybrid'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Layers className="h-3 w-3" />
              {t.catalog.mapHybrid}
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCenterCity}
              className="inline-flex items-center gap-1 rounded-full border border-slate-900/12 dark:border-white/20 bg-white/60 dark:bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-foreground hover:border-brand transition-colors cursor-pointer"
            >
              <Crosshair className="h-3 w-3 text-brand" />
              {t.organizer.venueCenterCityBtn}
            </button>
            {hasPinnedCoords && (
              <button
                type="button"
                onClick={handleClearVenue}
                className="inline-flex items-center gap-1 rounded-full border border-slate-900/12 dark:border-white/20 bg-white/60 dark:bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                {t.organizer.venueClearBtn}
              </button>
            )}
          </div>
        </div>

        <div
          className={`yandex-map-host relative h-[240px] sm:h-[270px] w-full overflow-hidden rounded-[16px] border border-white/50 dark:border-white/20 ${
            isDark && layerMode === 'scheme' ? 'yandex-dark-tiles' : ''
          }`}
        >
          <div ref={mapHostRef} className="h-full w-full" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <span>
            {reversing ? t.organizer.venueLoadingAddress : t.organizer.venueHint}
          </span>
          {hasPinnedCoords && (
            <span className="font-semibold text-brand">
              {t.organizer.venuePinnedTag}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
