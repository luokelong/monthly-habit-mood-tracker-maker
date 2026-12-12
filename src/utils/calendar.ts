import type { HabitItem } from '../types/print';

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

// Indexed by JavaScript Date#getDay(): 0 = Sunday .. 6 = Saturday
export const WEEKDAY_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;

export const MIN_TRACKER_YEAR = 2020;
export const MAX_TRACKER_YEAR = 2035;
export const MAX_HABITS = 15;

export interface CalendarDay {
  day: number;
  dayOfWeek: number;
  initial: string;
  isWeekend: boolean;
}

export interface MonthCalendar {
  year: number;
  monthIndex: number;
  monthName: string;
  daysInMonth: number;
  isLeapYear: boolean;
  isLeapFebruary: boolean;
  weekendCount: number;
  days: CalendarDay[];
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getMonthCalendar(year: number, monthIndex: number): MonthCalendar {
  const safeYear = Math.min(MAX_TRACKER_YEAR, Math.max(MIN_TRACKER_YEAR, Math.trunc(year)));
  const safeMonth = Math.min(11, Math.max(0, Math.trunc(monthIndex)));
  const daysInMonth = new Date(safeYear, safeMonth + 1, 0).getDate();
  const leap = isLeapYear(safeYear);

  const days: CalendarDay[] = [];
  let weekendCount = 0;

  for (let day = 1; day <= daysInMonth; day += 1) {
    const dayOfWeek = new Date(safeYear, safeMonth, day).getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    if (isWeekend) {
      weekendCount += 1;
    }
    days.push({
      day,
      dayOfWeek,
      initial: WEEKDAY_INITIALS[dayOfWeek],
      isWeekend,
    });
  }

  return {
    year: safeYear,
    monthIndex: safeMonth,
    monthName: MONTH_NAMES[safeMonth],
    daysInMonth,
    isLeapYear: leap,
    isLeapFebruary: leap && safeMonth === 1,
    weekendCount,
    days,
  };
}

export interface HabitPreset {
  id: 'wellness' | 'productivity' | 'mindful';
  label: string;
  subtitle: string;
  habits: Array<{ label: string; goal: string }>;
}

export const HABIT_PRESETS: HabitPreset[] = [
  {
    id: 'wellness',
    label: 'Wellness',
    subtitle: 'Small daily actions build lasting momentum.',
    habits: [
      { label: 'Drink 8 glasses of water', goal: '28' },
      { label: '30-minute walk or workout', goal: '22' },
      { label: 'Sleep 7+ hours', goal: '26' },
      { label: 'Eat whole foods / greens', goal: '25' },
      { label: 'Stretch & mobility (10 min)', goal: '20' },
      { label: 'Take daily vitamins', goal: '28' },
      { label: 'No screens 30 min before bed', goal: '22' },
      { label: 'Step outside for sunlight', goal: '25' },
    ],
  },
  {
    id: 'productivity',
    label: 'Productivity',
    subtitle: 'Consistent focus beats occasional intensity.',
    habits: [
      { label: 'Plan top 3 daily priorities', goal: '22' },
      { label: '90-min deep work block', goal: '20' },
      { label: 'Clear inbox to zero', goal: '20' },
      { label: 'Read 20 pages', goal: '25' },
      { label: 'Review budget & expenses', goal: '15' },
      { label: 'Tidy desk at day end', goal: '22' },
      { label: 'Learn a new skill (30 min)', goal: '18' },
      { label: 'Zero social media before noon', goal: '22' },
    ],
  },
  {
    id: 'mindful',
    label: 'Mindful Living',
    subtitle: 'Slow down, notice the good, and stay grounded.',
    habits: [
      { label: '10-minute morning meditation', goal: '25' },
      { label: 'Write 3 gratitude notes', goal: '28' },
      { label: 'Journal evening reflections', goal: '22' },
      { label: 'Creative hobby (15 min)', goal: '18' },
      { label: 'Connect with friend or family', goal: '15' },
      { label: 'Practice slow breathing', goal: '25' },
      { label: 'Read fiction before sleep', goal: '20' },
    ],
  },
];

export function createHabitItems(
  entries: Array<{ label: string; goal: string }>,
  prefix = 'habit'
): HabitItem[] {
  return entries.slice(0, MAX_HABITS).map((entry, idx) => ({
    id: `${prefix}-${idx + 1}`,
    label: entry.label,
    goal: entry.goal,
  }));
}
