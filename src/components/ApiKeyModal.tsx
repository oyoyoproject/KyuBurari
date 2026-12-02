import { useEffect, useState } from 'react';
import type { Lang, TranslationKey } from '../i18n/translations';

interface ApiKeyModalProps {
  isOpen: boolean;
  initialKey: string;
  initialPersisted: boolean;
  t: (key: TranslationKey) => string;
  onClose: () => void;
  onSave: (key: string, persist: boolean) => void;
  onDelete: () => void;
}

export function ApiKeyModal({
  isOpen,
  initialKey,
  initialPersisted,
  t,
  onClose,
  onSave,
  onDelete,
}: ApiKeyModalProps) {
  const [inputValue, setInputValue] = useState(initialKey);
  const [showKey, setShowKey] = useState(false);
  const [persistInLocal, setPersistInLocal] = useState(initialPersisted);

  useEffect(() => {
    if (!isOpen) return;
    setInputValue(initialKey);
    setShowKey(false);
    setPersistInLocal(initialKey ? initialPersisted : true);
  }, [isOpen, initialKey, initialPersisted]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inputValue.replace(/^Bearer\s+/i, '').trim();
    if (!cleaned) return;
    onSave(cleaned, persistInLocal);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="keyModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="flex w-full max-w-[430px] flex-col gap-4 rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 id="keyModalTitle" className="text-lg font-extrabold text-slate-900">
            {t('modal.title')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('modal.closeAria')}
            className="cursor-pointer rounded p-1 text-xl leading-none text-slate-400 hover:text-slate-800"
          >
            &times;
          </button>
        </div>

        <p className="text-[13.5px] leading-relaxed text-slate-600">
          <span>{t('modal.descPrefix')}</span>
          <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">
            foot-walking / round_trip
          </code>
          <span>{t('modal.descMid')}</span>
          <a
            href="https://account.heigit.org"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-emerald-600 hover:underline"
          >
            {t('modal.portalLink')}
          </a>
          <span>{t('modal.descSuffix')}</span>
        </p>

        <div>
          <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 py-1 pr-1.5 pl-3 focus-within:border-emerald-500 focus-within:bg-white focus-within:ring-3 focus-within:ring-emerald-500/15">
            <input
              type={showKey ? 'text' : 'password'}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={t('modal.placeholder')}
              autoComplete="off"
              data-1p-ignore
              data-lpignore="true"
              spellCheck={false}
              autoFocus
              className="w-full flex-1 bg-transparent py-2 font-mono text-[13.5px] text-slate-900 outline-none"
            />
            <button
              type="button"
              onClick={() => setShowKey((prev) => !prev)}
              className="cursor-pointer rounded-md px-2 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-200"
            >
              {showKey ? t('modal.hide') : t('modal.show')}
            </button>
          </div>

          <label className="mt-2 flex cursor-pointer items-center gap-2 text-[12.5px] text-slate-600 select-none">
            <input
              type="checkbox"
              checked={persistInLocal}
              onChange={(e) => setPersistInLocal(e.target.checked)}
              className="h-4 w-4 cursor-pointer accent-emerald-500"
            />
            <span>{t('modal.persistLabel')}</span>
          </label>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-slate-500">
          🔒 <strong className="text-slate-700">{t('modal.byokTitle')}</strong>:{' '}
          <span>{t('modal.byokDesc')}</span>
        </div>

        <div className="flex items-center justify-end gap-2">
          {initialKey && (
            <button
              type="button"
              onClick={onDelete}
              className="mr-auto cursor-pointer rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] font-semibold text-red-600 hover:bg-red-100"
            >
              {t('modal.delete')}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-[13px] font-semibold text-slate-600 hover:bg-slate-50"
          >
            {t('modal.cancel')}
          </button>
          <button
            type="submit"
            className="cursor-pointer rounded-lg bg-emerald-500 px-4.5 py-2.5 text-[13.5px] font-bold text-white hover:bg-emerald-600"
          >
            {t('modal.save')}
          </button>
        </div>
      </form>
    </div>
  );
}
export type { Lang };
