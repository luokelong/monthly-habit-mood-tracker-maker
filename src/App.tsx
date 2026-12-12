import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Download, Lock, Plus, Trash2 } from 'lucide-react';
import { WorkspaceLayout } from './components/WorkspaceLayout';
import { HabitTrackerCanvas, THEME_OPTIONS } from './components/HabitTrackerCanvas';
import type {
  BottomModuleId,
  HabitItem,
  HostContext,
  HostTier,
  PaperSize,
  ThemeId,
  ToastNotice,
} from './types/print';
import {
  DEFAULT_HOST_CONTEXT,
  PAPER_CONFIGS,
  exportSvgStream,
  formatBytes,
  isStandaloneWindow,
  subscribeHostInit,
} from './utils/printBridge';
import { buildStorageKey, usePersistedFormState } from './utils/formStorage';
import {
  HABIT_PRESETS,
  MAX_HABITS,
  MAX_TRACKER_YEAR,
  MIN_TRACKER_YEAR,
  MONTH_NAMES,
  createHabitItems,
  getMonthCalendar,
} from './utils/calendar';

const TOOL_SLUG = 'monthly-habit-mood-tracker-maker';
const FORM_STORAGE_KEY = buildStorageKey(TOOL_SLUG, 1);
const SHEET_PAGE_COUNT = 1;

interface TrackerFormState extends Record<string, unknown> {
  monthIndex: number;
  year: number;
  title: string;
  subtitle: string;
  habits: HabitItem[];
  showSummaryCols: boolean;
  bottomModule: BottomModuleId;
  paperSize: PaperSize;
  themeId: ThemeId;
}

const VALID_THEME_IDS = new Set<ThemeId>(THEME_OPTIONS.map((option) => option.id));
const VALID_BOTTOM_MODULES = new Set<BottomModuleId>([
  'mood-grid',
  'reflection-lines',
  'none',
]);

const YEAR_OPTIONS = Array.from(
  { length: MAX_TRACKER_YEAR - MIN_TRACKER_YEAR + 1 },
  (_, idx) => MIN_TRACKER_YEAR + idx
);

const BOTTOM_MODULE_OPTIONS: Array<{
  id: BottomModuleId;
  name: string;
  description: string;
}> = [
  {
    id: 'mood-grid',
    name: 'Daily Mood Pixel Grid',
    description: '5-level mood legend with aligned daily pixel row',
  },
  {
    id: 'reflection-lines',
    name: 'Monthly Reflection Lines',
    description: 'Guided wins, next-month focus & gratitude lines',
  },
  {
    id: 'none',
    name: 'None',
    description: 'Clean full-height habit grid with taller rows',
  },
];

function getDefaultDate(): { monthIndex: number; year: number } {
  const now = new Date();
  const clampedYear = Math.min(
    MAX_TRACKER_YEAR,
    Math.max(MIN_TRACKER_YEAR, now.getFullYear())
  );
  return {
    monthIndex: now.getMonth(),
    year: clampedYear,
  };
}

function createDefaultFormState(): TrackerFormState {
  const { monthIndex, year } = getDefaultDate();
  const starterPreset = HABIT_PRESETS[0];
  return {
    monthIndex,
    year,
    title: 'Monthly Habit & Mood Tracker',
    subtitle: starterPreset.subtitle,
    habits: createHabitItems(starterPreset.habits, 'wellness'),
    showSummaryCols: true,
    bottomModule: 'mood-grid',
    paperSize: 'letter',
    themeId: 'ink-saver',
  };
}

const DEFAULT_FORM_STATE: TrackerFormState = createDefaultFormState();

function sanitizeGoal(raw: unknown): string {
  if (typeof raw !== 'string') {
    return '';
  }
  return raw.replace(/[^0-9]/g, '').slice(0, 2);
}

function sanitizeHabits(raw: unknown, fallback: HabitItem[]): HabitItem[] {
  if (!Array.isArray(raw)) {
    return fallback;
  }
  const sanitized: HabitItem[] = [];
  for (let i = 0; i < Math.min(raw.length, MAX_HABITS); i += 1) {
    const entry = raw[i];
    if (!entry || typeof entry !== 'object') {
      continue;
    }
    const obj = entry as Record<string, unknown>;
    const id =
      typeof obj.id === 'string' && obj.id.trim().length > 0
        ? obj.id.slice(0, 40)
        : `habit-${i + 1}`;
    const label = typeof obj.label === 'string' ? obj.label.slice(0, 40) : '';
    const goal = sanitizeGoal(obj.goal);
    sanitized.push({ id, label, goal });
  }
  return sanitized;
}

function sanitizeFormState(
  raw: Record<string, unknown>,
  defaults: TrackerFormState
): TrackerFormState {
  const monthIndex =
    typeof raw.monthIndex === 'number' &&
    Number.isInteger(raw.monthIndex) &&
    raw.monthIndex >= 0 &&
    raw.monthIndex <= 11
      ? raw.monthIndex
      : defaults.monthIndex;

  const year =
    typeof raw.year === 'number' &&
    Number.isInteger(raw.year) &&
    raw.year >= MIN_TRACKER_YEAR &&
    raw.year <= MAX_TRACKER_YEAR
      ? raw.year
      : defaults.year;

  const title =
    typeof raw.title === 'string' ? raw.title.slice(0, 60) : defaults.title;

  const subtitle =
    typeof raw.subtitle === 'string' ? raw.subtitle.slice(0, 90) : defaults.subtitle;

  const habits = sanitizeHabits(raw.habits, defaults.habits);

  const showSummaryCols =
    typeof raw.showSummaryCols === 'boolean'
      ? raw.showSummaryCols
      : defaults.showSummaryCols;

  const bottomModule: BottomModuleId =
    typeof raw.bottomModule === 'string' &&
    VALID_BOTTOM_MODULES.has(raw.bottomModule as BottomModuleId)
      ? (raw.bottomModule as BottomModuleId)
      : defaults.bottomModule;

  const paperSize: PaperSize =
    raw.paperSize === 'letter' || raw.paperSize === 'a4'
      ? raw.paperSize
      : defaults.paperSize;

  const themeId: ThemeId =
    typeof raw.themeId === 'string' && VALID_THEME_IDS.has(raw.themeId as ThemeId)
      ? (raw.themeId as ThemeId)
      : defaults.themeId;

  return {
    monthIndex,
    year,
    title,
    subtitle,
    habits,
    showSummaryCols,
    bottomModule,
    paperSize,
    themeId,
  };
}

function toSafeFilename(rawTitle: string, monthName: string, year: number): string {
  const trimmedTitle = rawTitle.trim();
  if (!trimmedTitle) {
    return `${TOOL_SLUG}.pdf`;
  }
  const slug = `${monthName}-${year}-${trimmedTitle}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 56);
  return `${slug || TOOL_SLUG}.pdf`;
}

export default function App() {
  const [formState, setFormState] = usePersistedFormState(
    FORM_STORAGE_KEY,
    DEFAULT_FORM_STATE,
    sanitizeFormState
  );
  const {
    monthIndex,
    year,
    title,
    subtitle,
    habits,
    showSummaryCols,
    bottomModule,
    paperSize,
    themeId,
  } = formState;

  const pageCount = SHEET_PAGE_COUNT;

  const updateFormField = useCallback(
    <K extends keyof TrackerFormState>(field: K, value: TrackerFormState[K]) => {
      setFormState((prev) =>
        prev[field] === value ? prev : { ...prev, [field]: value }
      );
    },
    [setFormState]
  );

  const [hostContext, setHostContext] = useState<HostContext>(DEFAULT_HOST_CONTEXT);
  const showDevTierToggle = useMemo(
    () => import.meta.env.DEV && isStandaloneWindow(),
    []
  );
  const [devTierOverride, setDevTierOverride] = useState<HostTier | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const svgRefs = useRef<(SVGSVGElement | null)[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const habitSeqRef = useRef<number>(100);

  useEffect(() => {
    return subscribeHostInit((incoming) => {
      setHostContext(incoming);
    });
  }, []);

  useEffect(() => {
    svgRefs.current.length = pageCount;
  }, [pageCount]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((notice: Omit<ToastNotice, 'id'>) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), ...notice });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 5500);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const handleRegisterSvg = useCallback((pageIndex: number, el: SVGSVGElement | null) => {
    svgRefs.current[pageIndex] = el;
  }, []);

  const handleReset = useCallback(() => {
    setFormState(createDefaultFormState());
    showToast({
      tone: 'info',
      title: 'Workspace reset',
      detail: 'Restored current month, wellness habits, mood grid, and Ink Saver theme.',
    });
  }, [setFormState, showToast]);

  const handleAddHabit = useCallback(() => {
    setFormState((prev) => {
      if (prev.habits.length >= MAX_HABITS) {
        return prev;
      }
      habitSeqRef.current += 1;
      const nextItem: HabitItem = {
        id: `habit-${Date.now()}-${habitSeqRef.current}`,
        label: '',
        goal: '',
      };
      return {
        ...prev,
        habits: [...prev.habits, nextItem],
      };
    });
  }, [setFormState]);

  const handleUpdateHabit = useCallback(
    (id: string, field: 'label' | 'goal', value: string) => {
      setFormState((prev) => ({
        ...prev,
        habits: prev.habits.map((item) => {
          if (item.id !== id) {
            return item;
          }
          if (field === 'goal') {
            return { ...item, goal: sanitizeGoal(value) };
          }
          return { ...item, label: value.slice(0, 40) };
        }),
      }));
    },
    [setFormState]
  );

  const handleRemoveHabit = useCallback(
    (id: string) => {
      setFormState((prev) => ({
        ...prev,
        habits: prev.habits.filter((item) => item.id !== id),
      }));
    },
    [setFormState]
  );

  const handleApplyPreset = useCallback(
    (presetId: 'wellness' | 'productivity' | 'mindful') => {
      const preset = HABIT_PRESETS.find((item) => item.id === presetId);
      if (!preset) {
        return;
      }
      setFormState((prev) => ({
        ...prev,
        subtitle: preset.subtitle,
        habits: createHabitItems(preset.habits, preset.id),
      }));
      showToast({
        tone: 'info',
        title: `${preset.label} preset loaded`,
        detail: `${preset.habits.length} habits added · ${MAX_HABITS - preset.habits.length} blank write-in rows remaining.`,
      });
    },
    [setFormState, showToast]
  );

  const handleClearHabits = useCallback(() => {
    setFormState((prev) => ({
      ...prev,
      habits: [],
    }));
    showToast({
      tone: 'info',
      title: 'Habit list cleared',
      detail: 'All 15 rows now print as clean blank write-in lines.',
    });
  }, [setFormState, showToast]);

  const calendar = useMemo(() => getMonthCalendar(year, monthIndex), [year, monthIndex]);
  const paper = PAPER_CONFIGS[paperSize];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const effectiveTier: HostTier =
    showDevTierToggle && devTierOverride !== null ? devTierOverride : hostContext.tier;
  const showProLock = activeTheme.isPro && effectiveTier === 'free';

  const filledHabitCount = useMemo(
    () => habits.filter((h) => h.label.trim().length > 0).length,
    [habits]
  );
  const blankRowCount = MAX_HABITS - filledHabitCount;

  const handleExport = () => {
    const activeRefs = svgRefs.current.slice(0, pageCount);
    const result = exportSvgStream(activeRefs, {
      pageSize: paper.id,
      widthPt: paper.widthPt,
      heightPt: paper.heightPt,
      filename: toSafeFilename(title, calendar.monthName, calendar.year),
      isProTheme: activeTheme.isPro,
    });

    if (result.pageCount === 0) {
      showToast({
        tone: 'error',
        title: 'No printable vector sheets found',
        detail: 'Unable to serialize SVG stream from the preview stage.',
      });
      return;
    }

    const sizeLabel = formatBytes(result.totalBytes);
    const proFlag = activeTheme.isPro ? 'Pro theme' : 'Free theme';

    if (result.mode === 'standalone') {
      showToast({
        tone: 'success',
        title: 'Vector SVG stream generated',
        detail: `${calendar.monthName} ${calendar.year} · ${paper.shortLabel} · ${proFlag} · ${sizeLabel}`,
      });
    } else if (result.mode === 'iframe') {
      showToast({
        tone: 'info',
        title: 'Sent to PrintReady host',
        detail: `${calendar.monthName} ${calendar.year} · ${paper.shortLabel} · ${sizeLabel}`,
      });
    } else if (result.mode === 'android') {
      showToast({
        tone: 'info',
        title: 'Sent to Android print bridge',
        detail: `${calendar.monthName} ${calendar.year} · ${paper.shortLabel} · ${sizeLabel}`,
      });
    } else {
      showToast({
        tone: 'info',
        title: 'Sent to iOS print bridge',
        detail: `${calendar.monthName} ${calendar.year} · ${paper.shortLabel} · ${sizeLabel}`,
      });
    }
  };

  const headerActions = (
    <>
      <span className="text-xs font-medium text-slate-500 sm:hidden">Paper Size</span>

      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {showDevTierToggle ? (
          <div
            role="group"
            aria-label="Simulate host tier"
            className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
          >
            {(['free', 'pro'] as const).map((tierValue) => {
              const active = effectiveTier === tierValue;
              return (
                <button
                  key={tierValue}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDevTierOverride(tierValue)}
                  className={`min-h-[28px] sm:min-h-[30px] px-2.5 py-1 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    active
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tierValue}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Paper Size Selector */}
        <div
          role="group"
          aria-label="Paper size"
          className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
        >
          {(['letter', 'a4'] as PaperSize[]).map((sizeKey) => {
            const cfg = PAPER_CONFIGS[sizeKey];
            const isSelected = paperSize === sizeKey;
            return (
              <button
                key={sizeKey}
                type="button"
                aria-pressed={isSelected}
                onClick={() => updateFormField('paperSize', sizeKey)}
                className={`min-h-[28px] sm:min-h-[30px] px-2.5 sm:px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cfg.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );

  const primaryAction = (
    <button
      type="button"
      onClick={handleExport}
      className="w-full lg:w-auto min-h-[42px] lg:min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:bg-slate-950 shadow-xs transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap touch-manipulation cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
    >
      {showProLock ? (
        <Lock className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
      ) : (
        <Download className="w-4 h-4 text-slate-200 shrink-0" aria-hidden="true" />
      )}
      <span className="truncate">Download Vector PDF</span>
    </button>
  );

  const controls = (
    <>
      {/* 1. Month, Year & Sheet Header */}
      <section aria-labelledby="section-calendar" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-calendar" className="text-xs font-semibold text-slate-900">
            1. Month, Year &amp; Header
          </h2>
          <button
            type="button"
            onClick={handleReset}
            className="text-xs font-medium text-slate-400 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 rounded px-1 py-0.5"
          >
            Reset
          </button>
        </div>

        <div className="grid grid-cols-5 gap-2.5">
          <div className="col-span-3 min-w-0 space-y-1.5">
            <label htmlFor="tracker-month" className="text-xs font-medium text-slate-700 block">
              Month
            </label>
            <div className="relative">
              <select
                id="tracker-month"
                value={monthIndex}
                onChange={(e) => updateFormField('monthIndex', Number(e.target.value))}
                className="appearance-none w-full min-w-0 max-w-full h-[42px] lg:h-[40px] pl-3 pr-8 py-0 leading-normal text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors cursor-pointer"
              >
                {MONTH_NAMES.map((name, idx) => (
                  <option key={name} value={idx}>
                    {name}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
                aria-hidden="true"
              />
            </div>
          </div>

          <div className="col-span-2 min-w-0 space-y-1.5">
            <label htmlFor="tracker-year" className="text-xs font-medium text-slate-700 block">
              Year
            </label>
            <div className="relative">
              <select
                id="tracker-year"
                value={year}
                onChange={(e) => updateFormField('year', Number(e.target.value))}
                className="appearance-none w-full min-w-0 max-w-full h-[42px] lg:h-[40px] pl-3 pr-8 py-0 leading-normal text-base lg:text-sm text-slate-900 font-tabular bg-slate-50/70 border border-slate-300 rounded-xl hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors cursor-pointer"
              >
                {YEAR_OPTIONS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>

        {/* Unboxed tabular calendar summary */}
        <p className="text-[11px] text-slate-500 font-tabular flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
          <span>{calendar.daysInMonth} days</span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>{calendar.weekendCount} weekend days shaded</span>
          {calendar.isLeapFebruary ? (
            <>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="font-medium text-slate-700">Leap year</span>
            </>
          ) : null}
        </p>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="sheet-title" className="text-xs font-medium text-slate-700">
              Sheet Title
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {title.length}/60
            </span>
          </div>
          <input
            id="sheet-title"
            type="text"
            value={title}
            maxLength={60}
            onChange={(e) => updateFormField('title', e.target.value)}
            placeholder="Monthly Habit & Mood Tracker"
            className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="sheet-subtitle" className="text-xs font-medium text-slate-700">
              Monthly Focus
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {subtitle.length}/90
            </span>
          </div>
          <input
            id="sheet-subtitle"
            type="text"
            value={subtitle}
            maxLength={90}
            onChange={(e) => updateFormField('subtitle', e.target.value)}
            placeholder="Small daily actions build lasting momentum."
            className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
          />
        </div>

        <label className="flex items-center gap-2.5 pt-0.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showSummaryCols}
            onChange={(e) => updateFormField('showSummaryCols', e.target.checked)}
            className="w-4 h-4 rounded border-slate-300 text-slate-900 accent-slate-900 cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900"
          />
          <span className="text-xs font-medium text-slate-700">
            Include Goal &amp; Done summary columns
          </span>
        </label>
      </section>

      <div className="border-t border-slate-100" />

      {/* 2. Habit List (up to 15) */}
      <section aria-labelledby="section-habits" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-habits" className="text-xs font-semibold text-slate-900">
            2. Habit List
          </h2>
          <span className="text-[11px] text-slate-500 font-tabular whitespace-nowrap">
            {filledHabitCount}/{MAX_HABITS} filled · {blankRowCount} blank
          </span>
        </div>

        {/* Starter Presets */}
        <div
          role="group"
          aria-label="Habit starter presets"
          className="flex flex-wrap items-center gap-1.5"
        >
          {HABIT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleApplyPreset(preset.id)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900"
            >
              {preset.label}
            </button>
          ))}
          <button
            type="button"
            onClick={handleClearHabits}
            className="px-2.5 py-1.5 rounded-lg border border-transparent text-xs font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900"
          >
            Clear All
          </button>
        </div>

        {/* Editable Habit Rows */}
        {habits.length > 0 ? (
          <div className="space-y-2">
            {habits.map((habit, idx) => (
              <div key={habit.id} className="flex items-center gap-1.5">
                <span className="w-5 text-[11px] font-mono font-tabular text-slate-400 text-right shrink-0">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <input
                  type="text"
                  value={habit.label}
                  maxLength={40}
                  aria-label={`Habit ${idx + 1} name`}
                  onChange={(e) => handleUpdateHabit(habit.id, 'label', e.target.value)}
                  placeholder={`Habit ${idx + 1}`}
                  className="flex-1 min-w-0 min-h-[38px] px-2.5 py-1.5 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-lg placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
                />
                {showSummaryCols ? (
                  <input
                    type="text"
                    inputMode="numeric"
                    value={habit.goal}
                    maxLength={2}
                    aria-label={`Habit ${idx + 1} monthly goal`}
                    onChange={(e) => handleUpdateHabit(habit.id, 'goal', e.target.value)}
                    placeholder="Goal"
                    className="w-[58px] shrink-0 min-h-[38px] px-1.5 py-1.5 text-base lg:text-sm text-center font-tabular text-slate-900 bg-slate-50/70 border border-slate-300 rounded-lg placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
                  />
                ) : null}
                <button
                  type="button"
                  onClick={() => handleRemoveHabit(habit.id)}
                  aria-label={`Remove habit ${idx + 1}`}
                  className="w-8 h-8 shrink-0 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 leading-relaxed">
            No custom habits entered. All 15 rows on the sheet will print as blank write-in
            lines—or click Add Habit or choose a preset above.
          </p>
        )}

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <button
            type="button"
            disabled={habits.length >= MAX_HABITS}
            onClick={handleAddHabit}
            className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:border-slate-400 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {habits.length >= MAX_HABITS ? 'Maximum 15 Habits' : 'Add Habit'}
            </span>
          </button>

          <span className="text-[11px] text-slate-400 leading-tight text-right">
            Unused slots print blank
          </span>
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* 3. Bottom Module */}
      <section aria-labelledby="section-bottom-module" className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-bottom-module" className="text-xs font-semibold text-slate-900">
            3. Bottom Module
          </h2>
          <span className="text-[11px] text-slate-500 whitespace-nowrap">
            Lower page section
          </span>
        </div>

        <div role="radiogroup" aria-label="Bottom module" className="space-y-2">
          {BOTTOM_MODULE_OPTIONS.map((option) => {
            const isSelected = bottomModule === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => updateFormField('bottomModule', option.id)}
                className={`w-full px-3 py-2.5 rounded-xl border-2 text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'border-slate-900 bg-slate-50/90 shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                <div className="text-xs font-semibold text-slate-900 leading-snug">
                  {option.name}
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">
                  {option.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* 4. Print Themes */}
      <section aria-labelledby="section-theme" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-theme" className="text-xs font-semibold text-slate-900">
            4. Print Themes
          </h2>
          <span className="text-[11px] text-slate-500 whitespace-nowrap">
            Live preview
          </span>
        </div>

        <div role="radiogroup" aria-label="Print theme" className="space-y-2.5">
          {THEME_OPTIONS.map((option) => {
            const isSelected = themeId === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => updateFormField('themeId', option.id)}
                className={`w-full p-3 rounded-xl border-2 text-left transition-colors flex items-center gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'border-slate-900 bg-slate-50/90 shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                {/* Left Swatch Preview Tile */}
                <div
                  className="w-10 h-10 rounded-lg border border-slate-200 bg-white flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <div className="flex items-center gap-1">
                    {option.swatchClasses.map((bgClass, idx) => (
                      <span
                        key={idx}
                        className={`w-2 h-5 rounded-xs border border-slate-900/10 block ${bgClass}`}
                      />
                    ))}
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-900 whitespace-nowrap">
                      {option.name}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span
                      className={`text-[11px] font-medium whitespace-nowrap ${
                        option.isPro ? 'text-slate-700' : 'text-slate-500'
                      }`}
                    >
                      {option.isPro ? 'Pro' : 'Free'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">
                    {option.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );

  const proNotice = showProLock ? (
    <div className="bg-amber-50/90 border-b border-amber-200/90 px-4 sm:px-6 py-2 flex items-center gap-2 text-xs text-amber-950">
      <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
      <p className="leading-snug min-w-0">
        <span className="font-semibold">Pro Theme</span>
        <span aria-hidden="true" className="mx-1.5 text-amber-400">
          ·
        </span>
        <span>Free to preview, Pro required to download.</span>
      </p>
    </div>
  ) : undefined;

  const printGuide = (
    <section
      aria-labelledby="print-guide-heading"
      className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 text-xs text-slate-600"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
        <h2 id="print-guide-heading" className="text-sm font-semibold text-slate-900">
          Print &amp; Paper Guide
        </h2>
        <span className="text-[11px] text-slate-500 font-tabular">
          Recommended · 28–32 lb (100–120 gsm) smooth paper
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 leading-relaxed">
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            1. Print at 100% / Actual Size
          </strong>
          Disable &ldquo;Fit to Page&rdquo; or &ldquo;Shrink to Fit&rdquo; so your 36 pt
          safe margins and aligned day columns stay exact.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            2. Prevent Marker Bleed
          </strong>
          Use 100–120 gsm matte paper if shading your Daily Mood Pixel Grid with mildliners,
          brush pens, or colored gel ink.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            3. Crisp Vector Grids
          </strong>
          Every weekday header, weekend tint, dot-grid circle, and hairline rule exports as
          pure scalable vector graphics at full printer DPI.
        </div>
      </div>
    </section>
  );

  return (
    <WorkspaceLayout
      toolTitle="Monthly Habit & Mood Tracker Maker"
      toolSubtitle="Custom monthly habit grid & mood log"
      paper={paper}
      pageCount={pageCount}
      controls={controls}
      headerActions={headerActions}
      primaryAction={primaryAction}
      proNotice={proNotice}
      printGuide={printGuide}
      toast={toast}
      onDismissToast={dismissToast}
      renderPreview={(sheetWidthClass) => (
        <HabitTrackerCanvas
          year={year}
          monthIndex={monthIndex}
          title={title}
          subtitle={subtitle}
          habits={habits}
          showSummaryCols={showSummaryCols}
          bottomModule={bottomModule}
          paper={paper}
          themeId={themeId}
          hostTier={effectiveTier}
          sheetWidthClass={sheetWidthClass}
          onRegisterSvg={handleRegisterSvg}
        />
      )}
    />
  );
}
