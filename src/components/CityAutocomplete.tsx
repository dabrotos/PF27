import {Loader2, MapPin, X} from 'lucide-react';
import React, {useEffect, useRef, useState} from 'react';
import {useLanguage} from '../i18n/LanguageContext';
import {apiRequest} from '../lib/api';
import type {CitySearchCandidate, DictionaryCity} from '../types';
import {Input} from './ui/input';

interface CityAutocompleteProps {
  mode: 'picker' | 'filter';
  countryId?: number | string | null;
  selectedCityId?: number | string | null;
  cities: DictionaryCity[];
  placeholder?: string;
  onSelectCity?: (city: DictionaryCity) => void;
  onFilterChange?: (selection: {
    cityId: string;
    queryFallback?: string;
    label?: string;
  }) => void;
  className?: string;
}

export const CityAutocomplete: React.FC<CityAutocompleteProps> = ({
  mode,
  countryId,
  selectedCityId,
  cities,
  placeholder,
  onSelectCity,
  onFilterChange,
  className = '',
}) => {
  const {lang, t, getCountryName} = useLanguage();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<CitySearchCandidate[]>([]);
  const [loading, setLoading] = useState(false);
  const [resolving, setResolving] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedCityObj = selectedCityId
    ? cities.find((c) => String(c.id) === String(selectedCityId)) || null
    : null;

  useEffect(() => {
    if (selectedCityObj && !open) {
      const displayName =
        lang === 'en'
          ? selectedCityObj.name_en || selectedCityObj.name_ru
          : selectedCityObj.name_ru;
      setQuery(displayName);
    } else if (!selectedCityId && mode === 'picker' && !open) {
      setQuery('');
    }
  }, [selectedCityId, selectedCityObj, lang, open, mode]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        if (mode === 'picker' && selectedCityObj) {
          setQuery(
            lang === 'en'
              ? selectedCityObj.name_en || selectedCityObj.name_ru
              : selectedCityObj.name_ru,
          );
        }
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [mode, selectedCityObj, lang]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      setLoading(true);
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (countryId) params.set('country_id', String(countryId));
      params.set('lang', lang);

      apiRequest<{items: CitySearchCandidate[]}>(
        `/dictionaries/cities/search?${params.toString()}`,
      )
        .then((res) => {
          if (!cancelled) setItems(res.items);
        })
        .catch(() => {
          if (!cancelled) setItems([]);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, countryId, lang, open]);

  const handleChoose = async (cand: CitySearchCandidate) => {
    const displayName = lang === 'en' ? cand.nameEn : cand.nameRu;

    if (mode === 'filter') {
      setQuery(displayName);
      setOpen(false);
      if (cand.existingCityId) {
        onFilterChange?.({cityId: String(cand.existingCityId), label: displayName});
      } else {
        onFilterChange?.({
          cityId: '',
          queryFallback: cand.nameRu,
          label: displayName,
        });
      }
      return;
    }

    if (cand.existingCityId) {
      const existing = cities.find((c) => c.id === cand.existingCityId) || {
        id: cand.existingCityId,
        country_id: cand.countryId,
        name_ru: cand.nameRu,
        name_en: cand.nameEn,
        lat: cand.lat,
        lng: cand.lng,
        country_iso: cand.countryIso,
        country_name: cand.countryNameRu,
        country_name_en: cand.countryNameEn,
      };
      setQuery(displayName);
      setOpen(false);
      onSelectCity?.(existing);
      return;
    }

    setResolving(true);
    try {
      const res = await apiRequest<{item: DictionaryCity}>('/dictionaries/cities/resolve', {
        method: 'POST',
        body: JSON.stringify({
          countryId: cand.countryId,
          nameRu: cand.nameRu,
          nameEn: cand.nameEn,
          lat: cand.lat,
          lng: cand.lng,
        }),
      });
      setQuery(displayName);
      setOpen(false);
      onSelectCity?.(res.item);
    } catch {
      // ignore
    } finally {
      setResolving(false);
    }
  };

  const handleClear = () => {
    setQuery('');
    if (mode === 'filter') {
      onFilterChange?.({cityId: '', queryFallback: ''});
    } else {
      setOpen(true);
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="relative">
        <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand" />
        <Input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
            if (mode === 'filter' && e.target.value === '') {
              onFilterChange?.({cityId: '', queryFallback: ''});
            }
          }}
          placeholder={placeholder || t.cityPicker.placeholder}
          className="pl-9 pr-9 min-h-[42px]"
          autoComplete="off"
        />
        {(loading || resolving) ? (
          <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-brand" />
        ) : query ? (
          <button
            type="button"
            onClick={handleClear}
            aria-label={t.cityPicker.clear}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>

      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 max-h-64 overflow-y-auto rounded-[20px] border border-white/65 dark:border-white/25 bg-white/92 dark:bg-[#181a1f]/95 p-1.5 backdrop-blur-2xl shadow-[0_16px_40px_rgba(0,0,0,0.28)]">
          {mode === 'filter' && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setOpen(false);
                onFilterChange?.({cityId: '', queryFallback: ''});
              }}
              className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold text-foreground hover:bg-slate-900/6 dark:hover:bg-white/10 cursor-pointer"
            >
              <span>{t.cityPicker.allCitiesOption}</span>
              <span className="text-[11px] text-muted-foreground">RU / BY / KZ / RS</span>
            </button>
          )}

          {loading && items.length === 0 ? (
            <div className="px-3 py-3 text-xs text-muted-foreground">
              {t.cityPicker.searching}
            </div>
          ) : items.length === 0 ? (
            <div className="px-3 py-3 text-xs text-muted-foreground">
              {t.cityPicker.notFound}
            </div>
          ) : (
            items.map((cand, i) => {
              const cityLabel = lang === 'en' ? cand.nameEn : cand.nameRu;
              const countryLabel = getCountryName({
                iso: cand.countryIso,
                name_ru: cand.countryNameRu,
                name_en: cand.countryNameEn,
              });
              return (
                <button
                  key={`${cand.countryIso}-${cand.nameRu}-${i}`}
                  type="button"
                  onClick={() => handleChoose(cand)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors hover:bg-slate-900/6 dark:hover:bg-white/10 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-foreground truncate">
                      {cityLabel}
                      {cand.region ? (
                        <span className="font-normal text-muted-foreground">
                          {' '}· {cand.region}
                        </span>
                      ) : null}
                    </div>
                    <div className="text-[11px] text-muted-foreground truncate">
                      {countryLabel} ({cand.countryIso})
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                      cand.source === 'db'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-[#FF5F00]/15 text-brand'
                    }`}
                  >
                    {cand.source === 'db' ? t.cityPicker.dbBadge : t.cityPicker.geoBadge}
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
