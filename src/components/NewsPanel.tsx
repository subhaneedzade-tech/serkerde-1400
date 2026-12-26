import { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import type { NewsItem, NewsSeverity } from '../data/news';

interface NewsPanelProps {
  countryName: string;
  items: NewsItem[];
  onFocusCountry?: (countryKey: string) => void;
  onClear: () => void;
  onClose: () => void;
}

type NewsFilter = 'all' | 'global' | 'unrest' | 'economy';

function getSeverityMeta(item: NewsItem): { label: string; textClass: string; borderClass: string } {
  if (item.category === 'war') {
    return {
      label: 'Təcili · Müharibə',
      textClass: 'text-rose-300',
      borderClass: 'border-rose-400/50 bg-[#2d1019]/75',
    };
  }
  if (item.category === 'global') {
    return {
      label: item.severity === 'positive' ? 'Qlobal · Müsbət' : 'Qlobal xəbər',
      textClass: item.severity === 'positive' ? 'text-emerald-300' : 'text-sky-300',
      borderClass:
        item.severity === 'positive'
          ? 'border-emerald-400/30 bg-emerald-950/20'
          : 'border-sky-400/28 bg-[#0b2338]/75',
    };
  }
  const severity: NewsSeverity = item.severity;
  switch (severity) {
    case 'critical':
      return {
        label: 'Üsyan · Təcili',
        textClass: 'text-rose-300',
        borderClass: 'border-rose-400/35 bg-rose-950/35',
      };
    case 'warning':
      return {
        label: 'Gərginlik',
        textClass: 'text-amber-300',
        borderClass: 'border-amber-400/25 bg-amber-950/20',
      };
    case 'positive':
      return {
        label: 'Müsbət',
        textClass: 'text-emerald-300',
        borderClass: 'border-emerald-400/25 bg-emerald-950/20',
      };
    default:
      return {
        label: 'Məlumat',
        textClass: 'text-slate-300',
        borderClass: 'border-slate-300/14 bg-slate-900/45',
      };
  }
}

export function NewsPanel({
  countryName,
  items,
  onFocusCountry,
  onClear,
  onClose,
}: NewsPanelProps) {
  const [filter, setFilter] = useState<NewsFilter>('all');

  const filtered =
    filter === 'all'
      ? items
      : filter === 'global'
        ? items.filter((item) => item.category === 'global' || item.category === 'war')
        : filter === 'unrest'
          ? items.filter((item) => item.category === 'unrest' || (item.category !== 'war' && item.severity === 'critical'))
          : items.filter((item) => item.category === 'economy');

  return (
    <aside
      role="dialog"
      aria-label="Xronika"
      className="panel-enter fixed inset-x-3 bottom-3 z-30 flex max-h-[70dvh] flex-col overflow-hidden rounded-xl border border-amber-300/25 bg-[#1c1610]/97 shadow-2xl md:inset-x-auto md:bottom-auto md:left-[203px] md:top-[76px] md:max-h-[calc(100dvh-100px)] md:w-[350px] md:rounded-l-none md:border-l-amber-300/15"
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-amber-300/18 bg-gradient-to-r from-[#2c2116] to-[#1c1610] px-4 py-3">
        <div className="min-w-0">
          <h2
            className="truncate text-base font-semibold text-amber-50"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            1400-cü il Xronikası
          </h2>
          <p className="truncate text-xs text-amber-200/70">
            {countryName} · {items.length} qeyd
          </p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {items.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              aria-label="Xəbərləri təmizlə"
              title="Təmizlə"
              className="flex h-9 w-9 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-700/70 hover:text-rose-300 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="flex h-9 w-9 items-center justify-center rounded-md text-slate-300 transition-colors hover:bg-slate-700/70 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex shrink-0 items-center gap-1 border-b border-slate-300/12 bg-[#081726]/55 px-3 py-2">
        {(
          [
            { id: 'all', label: 'Hamısı' },
            { id: 'global', label: 'Cahan' },
            { id: 'unrest', label: 'Üsyan' },
            { id: 'economy', label: 'Xəzinə' },
          ] as Array<{ id: NewsFilter; label: string }>
        ).map((tab) => {
          const isActive = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`h-8 flex-1 rounded-md px-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-amber-400/20 text-amber-200'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Feed */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2.5">
        {filtered.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-400">
            Bu kateqoriyada hələ xəbər yoxdur.
          </p>
        ) : (
          filtered.map((item) => {
            const meta = getSeverityMeta(item);
            return (
              <article
                key={item.id}
                className={`rounded-lg border p-3 ${meta.borderClass}`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className={`font-medium ${meta.textClass}`}>{meta.label}</span>
                  <span
                    className="text-slate-400 tabular-nums"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {item.timeLabel}
                  </span>
                </div>
                <h3 className="mt-1 text-sm font-semibold leading-snug text-slate-50">
                  {item.headline}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300/90">
                  {item.body}
                </p>
                {item.focusCountryKey && onFocusCountry && (
                  <button
                    type="button"
                    onClick={() => onFocusCountry(item.focusCountryKey!)}
                    className="mt-2 inline-flex h-7 items-center rounded-md border border-slate-300/20 bg-slate-900/60 px-2.5 text-[11px] font-medium text-amber-200 transition-colors hover:border-amber-300/45 hover:bg-slate-800 cursor-pointer"
                  >
                    Xəritədə bax →
                  </button>
                )}
              </article>
            );
          })
        )}
      </div>
    </aside>
  );
}
