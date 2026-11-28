import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Moon,
  Plus,
  Search,
  Sun,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import { DesignCard } from '../../core/DesignSystem';
import {
  computeCityTimeInfo,
  OFFLINE_WORLD_CITIES,
} from '../../core/clockUtils';

export const CitySearchScreen: React.FC = () => {
  const {
    settings,
    cities,
    addWorldCity,
    goBack,
    showToast,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';
  const [query, setQuery] = useState<string>('');
  const now = useMemo(() => new Date(), []);

  const existingTimeZonesAndNames = useMemo(
    () => new Set(cities.map((c) => `${c.nameAr}_${c.timeZoneId}`)),
    [cities]
  );

  const filteredCities = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return OFFLINE_WORLD_CITIES;
    return OFFLINE_WORLD_CITIES.filter(
      (item) =>
        item.nameAr.toLowerCase().includes(q) ||
        item.nameDe.toLowerCase().includes(q) ||
        item.countryAr.toLowerCase().includes(q) ||
        item.countryDe.toLowerCase().includes(q) ||
        item.timeZoneId.toLowerCase().includes(q)
    );
  }, [query]);

  const handleSelectCity = async (
    nameAr: string,
    nameDe: string,
    timeZoneId: string
  ) => {
    await addWorldCity(nameAr, nameDe, timeZoneId);
    showToast(t('savedToast'));
    goBack();
  };

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <DesignCard className="p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={goBack}
            className="min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold flex items-center gap-1.5 active:scale-95 transition"
          >
            {isAr ? (
              <ArrowRight className="w-4 h-4" />
            ) : (
              <ArrowLeft className="w-4 h-4" />
            )}
            <span>{t('backBtn')}</span>
          </button>

          <h1 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
            {t('screenCitySearch')}
          </h1>

          <div className="w-10" />
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
          <input
            type="text"
            dir="auto"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('worldClockSearchPlaceholder')}
            className="w-full min-h-[44px] ps-9 pe-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
          />
        </div>
      </DesignCard>

      {/* Offline Cities List */}
      <DesignCard className="p-2.5 space-y-1.5">
        {filteredCities.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-xs font-bold text-slate-400">
              {t('worldClockNoCityFound')}
            </p>
          </div>
        ) : (
          filteredCities.map((city) => {
            const info = computeCityTimeInfo(
              city.timeZoneId,
              now,
              settings.language,
              settings.timeFormat,
              settings.numberStyle
            );
            const alreadyAdded = existingTimeZonesAndNames.has(
              `${city.nameAr}_${city.timeZoneId}`
            );

            return (
              <button
                key={city.id}
                type="button"
                onClick={() =>
                  handleSelectCity(
                    city.nameAr,
                    city.nameDe,
                    city.timeZoneId
                  )
                }
                className="w-full min-h-[54px] px-3 py-2 rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 hover:border-amber-500 flex items-center justify-between gap-2 text-start transition active:scale-[0.99]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    {info.isDaytime ? (
                      <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    ) : (
                      <Moon className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    )}
                    <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                      {isAr ? city.nameAr : city.nameDe}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                      · {isAr ? city.countryAr : city.countryDe}
                    </span>
                  </div>
                  <p className="text-[10px] font-bold text-slate-400 mt-0.5">
                    {info.dayDiffLabel} · {info.utcOffsetLabel} ·{' '}
                    {info.diffFromLocalLabel}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
                    {info.formattedTime}
                  </span>
                  <div
                    className={`w-7 h-7 rounded-xl flex items-center justify-center ${
                      alreadyAdded
                        ? 'bg-emerald-500/15 text-emerald-600'
                        : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {alreadyAdded ? (
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    ) : (
                      <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </DesignCard>
    </div>
  );
};
