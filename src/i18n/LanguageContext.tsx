import React, {createContext, useContext, useEffect, useMemo, useRef, useState} from 'react';
import {apiRequest} from '../lib/api';
import {
  APP_STATUS_LABELS_BY_LANG,
  COUNTRY_NAMES_BY_ISO,
  FIELD_TYPE_LABELS_BY_LANG,
  FORMAT_LABELS_BY_LANG,
  type Lang,
  METRIC_LABELS_BY_LANG,
  ROLE_LABELS_BY_LANG,
  type Translations,
  UI_TRANSLATIONS,
} from './translations';

const STORAGE_KEY = 'placefest_lang';
const MANUAL_KEY = 'placefest_lang_manual';
const SESSION_GEO_KEY = 'placefest_geo_lang';

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  t: Translations;
  formatDate: (dateStr: string | null | undefined) => string;
  getFormatLabel: (format: string) => string;
  getMetricLabel: (metric: string) => string;
  getAppStatusLabel: (status: string) => string;
  getRoleLabel: (role: string, fallback?: string) => string;
  getFieldTypeLabel: (type: string) => string;
  getCountryName: (country: {iso?: string | null; name_ru?: string | null; name_en?: string | null}) => string;
  getCityName: (city: {name_ru?: string | null; name_en?: string | null; city_name?: string | null; city_name_en?: string | null}) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function readInitialLocale(): {lang: Lang; needsGeoFetch: boolean; hasFastGuess: boolean} {
  try {
    const manual = localStorage.getItem(MANUAL_KEY) === '1';
    const saved = localStorage.getItem(STORAGE_KEY);
    if (manual && (saved === 'en' || saved === 'ru')) {
      return {lang: saved, needsGeoFetch: false, hasFastGuess: true};
    }
    const geoCached = sessionStorage.getItem(SESSION_GEO_KEY);
    if (geoCached === 'en' || geoCached === 'ru') {
      return {lang: geoCached, needsGeoFetch: true, hasFastGuess: true};
    }
  } catch {
    // ignore storage restrictions
  }
  const nav = (typeof navigator !== 'undefined' ? navigator.language : 'ru').toLowerCase();
  return {
    lang: nav.startsWith('ru') ? 'ru' : 'en',
    needsGeoFetch: true,
    hasFastGuess: false,
  };
}

export const LanguageProvider: React.FC<{children: React.ReactNode}> = ({children}) => {
  const initial = useMemo(() => readInitialLocale(), []);
  const [lang, setLangState] = useState<Lang>(initial.lang);
  const [ready, setReady] = useState<boolean>(initial.hasFastGuess || !initial.needsGeoFetch);
  const manualOverrideRef = useRef<boolean>(!initial.needsGeoFetch);

  useEffect(() => {
    if (!initial.needsGeoFetch) return;
    let active = true;

    const timer = window.setTimeout(() => {
      if (active) setReady(true);
    }, 1100);

    apiRequest<{lang: Lang; countryCode: string | null; isFormerUssr: boolean}>('/geo/locale')
      .then((res) => {
        if (!active || manualOverrideRef.current) return;
        const detected: Lang = res.lang === 'en' ? 'en' : 'ru';
        try {
          sessionStorage.setItem(SESSION_GEO_KEY, detected);
        } catch {
          // ignore
        }
        setLangState(detected);
      })
      .catch(() => {
        // fallback stays as initial navigator guess
      })
      .finally(() => {
        window.clearTimeout(timer);
        if (active) setReady(true);
      });

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [initial.needsGeoFetch]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = UI_TRANSLATIONS[lang].metaTitle;
  }, [lang]);

  const setLang = (next: Lang) => {
    manualOverrideRef.current = true;
    try {
      localStorage.setItem(STORAGE_KEY, next);
      localStorage.setItem(MANUAL_KEY, '1');
    } catch {
      // ignore
    }
    setLangState(next);
  };

  const toggleLang = () => {
    setLang(lang === 'ru' ? 'en' : 'ru');
  };

  const value = useMemo<LanguageContextValue>(() => {
    const t = UI_TRANSLATIONS[lang];
    return {
      lang,
      setLang,
      toggleLang,
      t,
      formatDate: (dateStr) => {
        if (!dateStr) return '—';
        const clean = dateStr.slice(0, 10);
        const parts = clean.split('-');
        if (parts.length !== 3) return dateStr;
        if (lang === 'en') {
          const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
          const m = months[Number(parts[1]) - 1] || parts[1];
          return `${m} ${Number(parts[2])}, ${parts[0]}`;
        }
        return `${parts[2]}.${parts[1]}.${parts[0]}`;
      },
      getFormatLabel: (format) => FORMAT_LABELS_BY_LANG[lang][format] || format,
      getMetricLabel: (metric) => METRIC_LABELS_BY_LANG[lang][metric] || metric,
      getAppStatusLabel: (status) => APP_STATUS_LABELS_BY_LANG[lang][status] || status,
      getRoleLabel: (role, fallback) =>
        ROLE_LABELS_BY_LANG[lang][role] || fallback || role,
      getFieldTypeLabel: (type) => FIELD_TYPE_LABELS_BY_LANG[lang][type] || type,
      getCountryName: (country) => {
        const iso = (country.iso || '').toUpperCase();
        if (lang === 'en') {
          return country.name_en || (iso && COUNTRY_NAMES_BY_ISO.en[iso]) || country.name_ru || '';
        }
        return country.name_ru || (iso && COUNTRY_NAMES_BY_ISO.ru[iso]) || '';
      },
      getCityName: (city) => {
        if (lang === 'en') {
          return city.city_name_en || city.name_en || city.city_name || city.name_ru || '';
        }
        return city.city_name || city.name_ru || city.city_name_en || city.name_en || '';
      },
    };
  }, [lang]);

  if (!ready) {
    return <div className="min-h-screen bg-background" />;
  }

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
