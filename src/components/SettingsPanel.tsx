import {
  Globe,
  Music,
  RotateCcw,
  Settings,
  Sparkles,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  LANGUAGE_OPTIONS,
  getTranslations,
  type Language,
} from '../utils/i18n';
import {
  playCannonBoom,
  playSwordDraw,
  playVictoryFanfare,
} from '../utils/medievalSfx';

interface SettingsPanelProps {
  language: Language;
  musicEnabled: boolean;
  musicVolume: number; // 0..1
  sfxEnabled: boolean;
  sfxVolume: number; // 0..1
  onChangeLanguage: (lang: Language) => void;
  onToggleMusic: () => void;
  onChangeMusicVolume: (val: number) => void;
  onToggleSfx: () => void;
  onChangeSfxVolume: (val: number) => void;
  onResetGame: () => void;
  onClose: () => void;
}

export function SettingsPanel({
  language,
  musicEnabled,
  musicVolume,
  sfxEnabled,
  sfxVolume,
  onChangeLanguage,
  onToggleMusic,
  onChangeMusicVolume,
  onToggleSfx,
  onChangeSfxVolume,
  onResetGame,
  onClose,
}: SettingsPanelProps) {
  const t = getTranslations(language);

  return (
    <aside
      aria-label={t.settingsTitle}
      className="panel-enter fixed inset-x-3 bottom-16 z-30 flex max-h-[76dvh] flex-col overflow-hidden rounded-xl border border-amber-300/28 bg-[#1c1610]/97 shadow-2xl md:inset-x-auto md:bottom-auto md:left-[204px] md:top-[76px] md:max-h-[calc(100dvh-100px)] md:w-[320px] md:rounded-l-none"
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-amber-300/18 bg-gradient-to-r from-[#2c2115] to-[#1c1610] px-4 py-3">
        <div className="flex items-center gap-2">
          <Settings className="h-4 w-4 text-amber-300" aria-hidden="true" />
          <h2
            className="text-sm font-semibold text-amber-50 sm:text-base"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {t.settingsTitle}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="flex h-8 w-8 items-center justify-center rounded-md text-amber-100/75 transition-colors hover:bg-amber-900/45 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Body */}
      <div className="panel-scroll flex-1 space-y-5 overflow-y-auto px-4 py-4">
        {/* Language Selector */}
        <section className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-200">
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.settingsLanguage}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {LANGUAGE_OPTIONS.map((opt) => {
              const active = opt.id === language;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeLanguage(opt.id)}
                  className={`flex h-10 items-center justify-between rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-amber-300/80 bg-amber-700/75 text-amber-50 shadow-sm'
                      : 'border-amber-300/18 bg-[#251d15]/80 text-amber-100/80 hover:border-amber-300/45 hover:bg-amber-900/40'
                  }`}
                >
                  <span>{opt.native}</span>
                  <span
                    className={`text-[10px] font-bold ${
                      active ? 'text-amber-200' : 'text-amber-200/55'
                    }`}
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Background Music Controls */}
        <section className="space-y-2.5 border-t border-amber-300/14 pt-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-200">
              <Music className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.settingsMusic}</span>
            </div>
            <button
              type="button"
              onClick={onToggleMusic}
              className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                musicEnabled
                  ? 'border-emerald-400/45 bg-emerald-900/55 text-emerald-200'
                  : 'border-rose-400/40 bg-rose-950/55 text-rose-200'
              }`}
            >
              {musicEnabled ? (
                <Volume2 className="h-3 w-3" aria-hidden="true" />
              ) : (
                <VolumeX className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{musicEnabled ? t.on : t.off}</span>
            </button>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(musicVolume * 100)}
              disabled={!musicEnabled}
              onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
              aria-label={t.settingsMusic}
              className="h-1.5 flex-1 cursor-pointer accent-amber-400 disabled:opacity-40"
            />
            <span
              className="w-9 text-right text-xs text-amber-100 tabular-nums"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {musicEnabled ? `${Math.round(musicVolume * 100)}%` : '0%'}
            </span>
          </div>
        </section>

        {/* Sound Effects & Combat Audio Controls */}
        <section className="space-y-3 border-t border-amber-300/14 pt-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-200">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.settingsSfx}</span>
            </div>
            <button
              type="button"
              onClick={onToggleSfx}
              className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                sfxEnabled
                  ? 'border-emerald-400/45 bg-emerald-900/55 text-emerald-200'
                  : 'border-rose-400/40 bg-rose-950/55 text-rose-200'
              }`}
            >
              {sfxEnabled ? (
                <Volume2 className="h-3 w-3" aria-hidden="true" />
              ) : (
                <VolumeX className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{sfxEnabled ? t.on : t.off}</span>
            </button>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(sfxVolume * 100)}
              disabled={!sfxEnabled}
              onChange={(e) => onChangeSfxVolume(Number(e.target.value) / 100)}
              aria-label={t.settingsSfx}
              className="h-1.5 flex-1 cursor-pointer accent-amber-400 disabled:opacity-40"
            />
            <span
              className="w-9 text-right text-xs text-amber-100 tabular-nums"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {sfxEnabled ? `${Math.round(sfxVolume * 100)}%` : '0%'}
            </span>
          </div>

          {/* Sound Effect Test Buttons */}
          <div className="space-y-1.5 pt-1">
            <div className="text-[11px] text-amber-200/65">{t.settingsTestSounds}</div>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                disabled={!sfxEnabled}
                onClick={playSwordDraw}
                className="flex h-8 items-center justify-center gap-1 rounded-md border border-amber-300/20 bg-[#2a2016] text-[11px] font-medium text-amber-100 transition-colors hover:border-amber-300/50 hover:bg-amber-900/45 disabled:opacity-40 cursor-pointer"
              >
                <Swords className="h-3 w-3 text-rose-300" aria-hidden="true" />
                <span>{t.testSword}</span>
              </button>
              <button
                type="button"
                disabled={!sfxEnabled}
                onClick={playVictoryFanfare}
                className="flex h-8 items-center justify-center gap-1 rounded-md border border-amber-300/20 bg-[#2a2016] text-[11px] font-medium text-amber-100 transition-colors hover:border-amber-300/50 hover:bg-amber-900/45 disabled:opacity-40 cursor-pointer"
              >
                <Trophy className="h-3 w-3 text-amber-300" aria-hidden="true" />
                <span>{t.testVictory}</span>
              </button>
              <button
                type="button"
                disabled={!sfxEnabled}
                onClick={playCannonBoom}
                className="flex h-8 items-center justify-center gap-1 rounded-md border border-amber-300/20 bg-[#2a2016] text-[11px] font-medium text-amber-100 transition-colors hover:border-amber-300/50 hover:bg-amber-900/45 disabled:opacity-40 cursor-pointer"
              >
                <Sparkles className="h-3 w-3 text-orange-300" aria-hidden="true" />
                <span>{t.testCannon}</span>
              </button>
            </div>
          </div>
        </section>

        {/* New Game / Reset */}
        <section className="border-t border-amber-300/14 pt-4">
          <button
            type="button"
            onClick={() => {
              onResetGame();
              onClose();
            }}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-amber-300/25 bg-[#2a1e14] text-xs font-semibold text-amber-100 transition-colors hover:border-amber-300/55 hover:bg-amber-900/45 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            <span>{t.newGame}</span>
          </button>
          <p className="mt-1.5 text-center text-[10px] text-amber-200/55">{t.resetHint}</p>
        </section>
      </div>
    </aside>
  );
}
