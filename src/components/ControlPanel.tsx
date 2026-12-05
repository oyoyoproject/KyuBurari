import {
  formatDistance,
  formatDuration,
  formatNumber,
  type Lang,
  type TranslationKey,
} from '../i18n/translations';
import {
  PACE_OPTIONS,
  type LngLatPoint,
  type RouteSummary,
  type WalkingPace,
} from '../lib/ors';

const PRESET_MINUTES = [15, 30, 45, 60, 90] as const;
const PACE_KEYS: WalkingPace[] = ['stroll', 'slow', 'normal'];

interface ControlPanelProps {
  lang: Lang;
  hasApiKey: boolean;
  startPoint: LngLatPoint;
  locationSourceKey: TranslationKey;
  isLocating: boolean;
  minutes: number;
  pace: WalkingPace;
  isGenerating: boolean;
  generateLabelKey: 'action.generate' | 'action.generating' | 'action.adjusting';
  status: { message: string; type: 'error' | 'info' } | null;
  summary: RouteSummary | null;
  seed: number | null;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
  onLangChange: (lang: Lang) => void;
  onOpenKeyModal: () => void;
  onLocateGps: () => void;
  onMinutesChange: (minutes: number) => void;
  onPaceChange: (pace: WalkingPace) => void;
  onGenerate: () => void;
  onClearRoute: () => void;
}

export function ControlPanel({
  lang,
  hasApiKey,
  startPoint,
  locationSourceKey,
  isLocating,
  minutes,
  pace,
  isGenerating,
  generateLabelKey,
  status,
  summary,
  seed,
  t,
  onLangChange,
  onOpenKeyModal,
  onLocateGps,
  onMinutesChange,
  onPaceChange,
  onGenerate,
  onClearRoute,
}: ControlPanelProps) {
  const estMeters = minutes * PACE_OPTIONS[pace].metersPerMin;
  const estimatedSteps = summary ? Math.round(summary.distance / 0.7) : 0;

  return (
    <aside
      aria-label={t('panel.ariaLabel')}
      className="fixed inset-x-0 bottom-0 z-10 flex max-h-[62vh] w-full flex-col gap-3.5 overflow-y-auto rounded-t-[20px] border border-white/70 bg-white/94 p-4 shadow-xl backdrop-blur-md sm:fixed sm:inset-auto sm:top-4 sm:left-4 sm:max-h-[calc(100vh-32px)] sm:w-[370px] sm:max-w-[calc(100vw-32px)] sm:gap-4 sm:rounded-[18px] sm:p-5"
    >
      {/* Header */}
      <header className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-lg leading-tight font-extrabold tracking-tight text-slate-900">
            KyuBurari
          </h1>
          <p className="mt-0.5 text-xs text-slate-600">{t('app.subtitle')}</p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <select
            value={lang}
            onChange={(e) => onLangChange(e.target.value as Lang)}
            aria-label={t('lang.ariaLabel')}
            className="cursor-pointer rounded-full border border-slate-200 bg-white px-2 py-1 text-[11.5px] font-bold text-slate-600 outline-none hover:border-slate-300 hover:bg-slate-50"
          >
            <option value="ko">KO</option>
            <option value="en">EN</option>
            <option value="ja">JA</option>
          </select>

          <button
            type="button"
            onClick={onOpenKeyModal}
            title={t('key.tooltip')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
              hasApiKey
                ? 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                : 'border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                hasApiKey ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            <span>{hasApiKey ? t('key.set') : t('key.missing')}</span>
          </button>
        </div>
      </header>

      {/* Compact Location Bar */}
      <section className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="text-[13px] font-bold whitespace-nowrap text-slate-900">
            {t('location.title')}
          </span>
          <span
            title={`${startPoint.lat.toFixed(5)}, ${startPoint.lng.toFixed(5)}`}
            className="inline-flex max-w-[170px] items-center truncate rounded-full border border-emerald-500/25 bg-emerald-50 px-2 py-0.5 text-[11.5px] font-bold text-emerald-700"
          >
            {t(locationSourceKey)}
          </span>
        </div>

        <button
          type="button"
          onClick={onLocateGps}
          disabled={isLocating}
          title={t('location.gpsBtnTitle')}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold whitespace-nowrap text-slate-900 transition hover:border-sky-500 hover:bg-sky-50 hover:text-sky-600 disabled:cursor-wait disabled:opacity-60"
        >
          {isLocating ? t('location.gpsBtnLoading') : t('location.gpsBtn')}
        </button>
      </section>

      {/* Target Walking Time */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-[13px] font-bold text-slate-900">
          <label htmlFor="minutesInput">{t('duration.title')}</label>
          <span className="text-[11.5px] font-medium text-slate-400">
            {t('duration.hintMax', { dist: formatDistance(estMeters) })}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <input
            type="range"
            min={10}
            max={120}
            step={5}
            value={Math.min(120, Math.max(10, minutes))}
            onChange={(e) => onMinutesChange(Number(e.target.value))}
            aria-label={t('duration.sliderAria')}
            className="h-1.5 flex-1 cursor-pointer accent-emerald-500"
          />
          <div className="flex w-[84px] items-center rounded-lg border border-slate-200 bg-white px-2 py-1 focus-within:border-emerald-500 focus-within:ring-3 focus-within:ring-emerald-500/15">
            <input
              id="minutesInput"
              type="number"
              min={5}
              max={240}
              step={5}
              value={minutes}
              onChange={(e) => onMinutesChange(Number(e.target.value))}
              className="w-full bg-transparent text-right text-[15px] font-bold text-slate-900 tabular-nums outline-none"
            />
            <span className="ml-1 text-xs font-semibold text-slate-600">
              {t('duration.unit')}
            </span>
          </div>
        </div>

        <div
          className="grid grid-cols-5 gap-1.5"
          role="group"
          aria-label={t('duration.presetsAria')}
        >
          {PRESET_MINUTES.map((preset) => {
            const active = minutes === preset;
            const labelKey = `duration.preset${preset}` as TranslationKey;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => onMinutesChange(preset)}
                className={`cursor-pointer rounded-lg border py-1.5 text-xs transition ${
                  active
                    ? 'border-emerald-500 bg-emerald-50 font-bold text-emerald-700'
                    : 'border-slate-200 bg-white font-semibold text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {t(labelKey)}
              </button>
            );
          })}
        </div>
      </section>

      {/* Walking Pace */}
      <section className="flex flex-col gap-1.5">
        <span className="text-[13px] font-bold text-slate-900">
          {t('pace.title')}
        </span>
        <div
          className="grid grid-cols-3 gap-1.5"
          role="group"
          aria-label={t('pace.ariaLabel')}
        >
          {PACE_KEYS.map((key) => {
            const active = pace === key;
            const labelKey = `pace.${key}` as TranslationKey;
            const kmh = PACE_OPTIONS[key].kmh;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onPaceChange(key)}
                className={`flex cursor-pointer items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-xs transition ${
                  active
                    ? 'border-emerald-500 bg-emerald-50 font-bold text-emerald-700'
                    : 'border-slate-200 bg-white font-semibold text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span>{t(labelKey)}</span>
                <span
                  className={`text-[10.5px] font-medium ${
                    active ? 'text-emerald-600' : 'text-slate-400'
                  }`}
                >
                  {kmh} km/h
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Generate Action */}
      <button
        type="button"
        onClick={onGenerate}
        disabled={isGenerating}
        className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 px-4 py-3 text-[14.5px] font-bold text-white shadow-md shadow-emerald-500/25 transition hover:-translate-y-0.5 hover:shadow-lg disabled:translate-y-0 disabled:cursor-wait disabled:opacity-65"
      >
        {isGenerating && (
          <span
            className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white"
            aria-hidden="true"
          />
        )}
        <span>
          {isGenerating
            ? t(generateLabelKey)
            : summary
              ? t('action.reroll')
              : t('action.generate')}
        </span>
      </button>

      {/* Status / Error Banner */}
      {status && (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-xl border px-3 py-2.5 text-[12.5px] leading-snug font-medium ${
            status.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-blue-200 bg-blue-50 text-blue-700'
          }`}
        >
          {status.message}
        </div>
      )}

      {/* Route Result Summary */}
      {summary && (
        <section
          aria-live="polite"
          className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-gradient-to-b from-emerald-50 to-slate-50 p-3.5"
        >
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11.5px] font-bold text-emerald-700">
              {t('result.badge')}
            </span>
            <button
              type="button"
              onClick={onClearRoute}
              className="cursor-pointer text-xs text-slate-600 underline hover:text-red-500"
            >
              {t('result.clear')}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-lg border border-emerald-500/20 bg-white px-3 py-2.5">
              <div className="text-[11.5px] font-semibold text-slate-600">
                {t('result.durationLabel')}
              </div>
              <div className="mt-0.5 text-xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                {formatDuration(lang, summary.duration)}
              </div>
            </div>
            <div className="rounded-lg border border-emerald-500/20 bg-white px-3 py-2.5">
              <div className="text-[11.5px] font-semibold text-slate-600">
                {t('result.distanceLabel')}
              </div>
              <div className="mt-0.5 text-xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                {formatDistance(summary.distance)}
              </div>
            </div>
          </div>

          <div className="flex justify-between border-t border-dashed border-slate-300 pt-1.5 text-xs text-slate-600">
            <span>
              {t('result.steps', { steps: formatNumber(lang, estimatedSteps) })}
            </span>
            <span>{t('result.seed', { seed: seed ?? '-' })}</span>
          </div>
        </section>
      )}

      <p className="text-center text-[11.5px] text-slate-400">{t('map.hint')}</p>

      <footer className="border-t border-slate-200/80 pt-2 text-center text-[10.5px] leading-relaxed text-slate-400">
        <a
          href="https://openrouteservice.org/"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-slate-600"
        >
          © openrouteservice by HeiGIT
        </a>
        <span> | </span>
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-slate-600"
        >
          Data from OpenStreetMap
        </a>
        <span> (</span>
        <a
          href="https://creativecommons.org/licenses/by-sa/4.0/"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-slate-600"
        >
          CC BY-SA 4.0
        </a>
        <span>)</span>
      </footer>
    </aside>
  );
}
