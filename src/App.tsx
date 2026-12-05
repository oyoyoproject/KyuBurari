import { useCallback, useEffect, useState } from 'react';
import { ApiKeyModal } from './components/ApiKeyModal';
import { ControlPanel } from './components/ControlPanel';
import { MapView } from './components/MapView';
import {
  detectInitialLang,
  saveLang,
  translate,
  type Lang,
  type TranslationKey,
} from './i18n/translations';
import {
  generateWalkingLoop,
  ORS_BASE_SPEED_KMH,
  OrsError,
  PACE_OPTIONS,
  type LngLatPoint,
  type RouteGeoJSON,
  type WalkingPace,
} from './lib/ors';
import { keyStore } from './lib/storage';

const DEFAULT_CENTER: LngLatPoint = { lng: 126.978, lat: 37.5665 };
const PACE_STORAGE_KEY = 'kyuburari_pace';

function detectInitialPace(): WalkingPace {
  try {
    const saved = localStorage.getItem(PACE_STORAGE_KEY);
    if (saved === 'stroll' || saved === 'slow' || saved === 'normal') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'normal';
}

export function App() {
  const [lang, setLang] = useState<Lang>(() => detectInitialLang());
  const [storedKey, setStoredKey] = useState(() => keyStore.get());
  const [isKeyModalOpen, setIsKeyModalOpen] = useState(() => !keyStore.get().value);

  const [startPoint, setStartPoint] = useState<LngLatPoint>(DEFAULT_CENTER);
  const [locationSourceKey, setLocationSourceKey] =
    useState<TranslationKey>('location.default');
  const [flyTrigger, setFlyTrigger] = useState(0);
  const [isLocating, setIsLocating] = useState(false);

  const [minutes, setMinutes] = useState(30);
  const [pace, setPace] = useState<WalkingPace>(() => detectInitialPace());
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateLabelKey, setGenerateLabelKey] = useState<
    'action.generate' | 'action.generating' | 'action.adjusting'
  >('action.generate');
  const [status, setStatus] = useState<{
    message: string;
    type: 'error' | 'info';
  } | null>(null);

  const [route, setRoute] = useState<RouteGeoJSON | null>(null);
  const [seed, setSeed] = useState<number | null>(null);

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) =>
      translate(lang, key, params),
    [lang],
  );

  // Sync <html lang> and <title>
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t('app.pageTitle');
  }, [lang, t]);

  const handleLangChange = (nextLang: Lang) => {
    saveLang(nextLang);
    setLang(nextLang);
  };

  const locateUser = useCallback(
    (silentOnFail = false) => {
      if (!navigator.geolocation) {
        if (!silentOnFail) {
          setStatus({ message: t('status.geoUnsupported'), type: 'error' });
        }
        return;
      }

      setIsLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setIsLocating(false);
          setStatus(null);
          setStartPoint({
            lng: pos.coords.longitude,
            lat: pos.coords.latitude,
          });
          setLocationSourceKey('location.gps');
          setFlyTrigger((n) => n + 1);
        },
        (err) => {
          setIsLocating(false);
          if (!silentOnFail) {
            let key: TranslationKey = 'status.geoGeneric';
            if (!window.isSecureContext) key = 'status.geoInsecure';
            else if (err.code === 1) key = 'status.geoDenied';
            else if (err.code === 3) key = 'status.geoTimeout';
            setStatus({ message: t(key), type: 'error' });
          }
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 },
      );
    },
    [t],
  );

  // Attempt silent initial GPS positioning on mount
  useEffect(() => {
    locateUser(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleMinutesChange = (nextVal: number) => {
    const clamped = Math.min(240, Math.max(5, Number(nextVal) || 30));
    setMinutes(clamped);
  };

  const handlePaceChange = (nextPace: WalkingPace) => {
    setPace(nextPace);
    try {
      localStorage.setItem(PACE_STORAGE_KEY, nextPace);
    } catch {
      // Ignore storage access errors
    }
  };

  const handleGenerate = async () => {
    if (isGenerating) return;

    const apiKey = keyStore.get().value;
    if (!apiKey) {
      setIsKeyModalOpen(true);
      setStatus({ message: t('status.keyRequired'), type: 'info' });
      return;
    }

    let nextSeed = Math.floor(Math.random() * 90000) + 10000;
    if (nextSeed === seed) nextSeed += 1;
    setSeed(nextSeed);

    setIsGenerating(true);
    setStatus(null);
    setGenerateLabelKey('action.generating');

    try {
      const geojson = await generateWalkingLoop(
        apiKey,
        startPoint,
        minutes,
        nextSeed,
        pace,
        () => setGenerateLabelKey('action.adjusting'),
      );
      setRoute(geojson);
    } catch (err) {
      if (err instanceof OrsError) {
        if (err.isAuthError) setIsKeyModalOpen(true);
        setStatus({ message: t(err.code, err.params), type: 'error' });
      } else if (err instanceof TypeError) {
        setStatus({ message: t('status.networkError'), type: 'error' });
      } else {
        setStatus({ message: t('status.unknownError'), type: 'error' });
      }
    } finally {
      setIsGenerating(false);
      setGenerateLabelKey('action.generate');
    }
  };

  const rawSummary = route?.features[0]?.properties.summary ?? null;
  const summary = rawSummary
    ? {
        distance: rawSummary.distance,
        duration: rawSummary.duration * (ORS_BASE_SPEED_KMH / PACE_OPTIONS[pace].kmh),
      }
    : null;

  return (
    <main className="relative h-full w-full overflow-hidden">
      <MapView
        startPoint={startPoint}
        flyTrigger={flyTrigger}
        route={route}
        markerTitle={t('location.markerTitle')}
        onMapClick={(pt) => {
          setStartPoint(pt);
          setLocationSourceKey('location.click');
        }}
        onMarkerDragEnd={(pt) => {
          setStartPoint(pt);
          setLocationSourceKey('location.drag');
        }}
      />

      <ControlPanel
        lang={lang}
        hasApiKey={Boolean(storedKey.value)}
        startPoint={startPoint}
        locationSourceKey={locationSourceKey}
        isLocating={isLocating}
        minutes={minutes}
        pace={pace}
        isGenerating={isGenerating}
        generateLabelKey={generateLabelKey}
        status={status}
        summary={summary}
        seed={seed}
        t={t}
        onLangChange={handleLangChange}
        onOpenKeyModal={() => setIsKeyModalOpen(true)}
        onLocateGps={() => locateUser(false)}
        onMinutesChange={handleMinutesChange}
        onPaceChange={handlePaceChange}
        onGenerate={handleGenerate}
        onClearRoute={() => setRoute(null)}
      />

      <ApiKeyModal
        isOpen={isKeyModalOpen}
        initialKey={storedKey.value}
        initialPersisted={storedKey.persisted}
        t={t}
        onClose={() => setIsKeyModalOpen(false)}
        onSave={(key, persist) => {
          keyStore.set(key, persist);
          setStoredKey(keyStore.get());
          setStatus(null);
          setIsKeyModalOpen(false);
        }}
        onDelete={() => {
          keyStore.clear();
          setStoredKey(keyStore.get());
          setIsKeyModalOpen(false);
          setStatus({ message: t('status.keyDeleted'), type: 'info' });
        }}
      />
    </main>
  );
}
