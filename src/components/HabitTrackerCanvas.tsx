import React, { useMemo } from 'react';
import type {
  BottomModuleId,
  HabitItem,
  HostTier,
  PaperConfig,
  ThemeId,
  ThemeOption,
} from '../types/print';
import { MAX_HABITS, getMonthCalendar } from '../utils/calendar';

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'ink-saver',
    name: 'Ink Saver',
    description: 'Crisp black & white minimalist grid built for low-ink printing',
    isPro: false,
    swatchClasses: ['bg-[#FFFFFF]', 'bg-[#111111]', 'bg-[#F3F4F6]'],
  },
  {
    id: 'pastel-dot-journal',
    name: 'Pastel Dot Journal',
    description: 'Soft sage & blush headers paired with a vector dot-grid background',
    isPro: true,
    swatchClasses: ['bg-[#E8F1EC]', 'bg-[#F6E9E8]', 'bg-[#334155]'],
  },
  {
    id: 'dark-ink-luxury',
    name: 'Dark Ink Luxury',
    description: 'Editorial double-line border with classic serif typography',
    isPro: true,
    swatchClasses: ['bg-[#FFFFFF]', 'bg-[#18181B]', 'bg-[#9A7B4F]'],
  },
  {
    id: 'coastal-navy',
    name: 'Coastal Navy',
    description: 'Bold maritime navy header band with structured slate-blue accents',
    isPro: true,
    swatchClasses: ['bg-[#1E3A5F]', 'bg-[#6B8CAE]', 'bg-[#E2E8F0]'],
  },
];

interface MoodLevel {
  label: string;
  inkSaverFill: string;
  pastelFill: string;
  luxuryFill: string;
  coastalFill: string;
}

const MOOD_LEVELS: MoodLevel[] = [
  {
    label: 'Radiant',
    inkSaverFill: '#FFFFFF',
    pastelFill: '#A7D0B6',
    luxuryFill: '#18181B',
    coastalFill: '#1E3A5F',
  },
  {
    label: 'Good',
    inkSaverFill: '#FFFFFF',
    pastelFill: '#CEE3D5',
    luxuryFill: '#52525B',
    coastalFill: '#4A749E',
  },
  {
    label: 'Steady',
    inkSaverFill: '#FFFFFF',
    pastelFill: '#EBE4CC',
    luxuryFill: '#9A7B4F',
    coastalFill: '#8CA8C4',
  },
  {
    label: 'Low',
    inkSaverFill: '#FFFFFF',
    pastelFill: '#EDCBC3',
    luxuryFill: '#C7B8A1',
    coastalFill: '#CBD8E6',
  },
  {
    label: 'Rough',
    inkSaverFill: '#FFFFFF',
    pastelFill: '#CFC2DB',
    luxuryFill: '#E4E4E7',
    coastalFill: '#E6E2DA',
  },
];

interface ThemeVectorPalette {
  pageFill: string;
  headingFill: string;
  subtitleFill: string;
  mutedTextFill: string;
  accentColor: string;
  gridStrongStroke: string;
  gridLineStroke: string;
  weekendFill: string;
  weekendTextFill: string;
  headerSurfaceFill: string | null;
  moodHeaderFill: string | null;
  tableBackingFill: string | null;
  ruleStroke: string;
  titleFont: string;
  bodyFont: string;
  numFont: string;
}

const THEME_PALETTES: Record<ThemeId, ThemeVectorPalette> = {
  'ink-saver': {
    pageFill: '#FFFFFF',
    headingFill: '#111111',
    subtitleFill: '#4B5563',
    mutedTextFill: '#6B7280',
    accentColor: '#111111',
    gridStrongStroke: '#111111',
    gridLineStroke: '#D1D5DB',
    weekendFill: '#f3f4f6',
    weekendTextFill: '#374151',
    headerSurfaceFill: null,
    moodHeaderFill: null,
    tableBackingFill: null,
    ruleStroke: '#D1D5DB',
    titleFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    numFont: '"Helvetica", Arial, sans-serif',
  },
  'pastel-dot-journal': {
    pageFill: '#FFFFFF',
    headingFill: '#243442',
    subtitleFill: '#526576',
    mutedTextFill: '#6D7F8E',
    accentColor: '#6C9482',
    gridStrongStroke: '#7A968A',
    gridLineStroke: '#D6E0DB',
    weekendFill: '#f3f4f6',
    weekendTextFill: '#475569',
    headerSurfaceFill: '#E8F1EC',
    moodHeaderFill: '#F6E9E8',
    tableBackingFill: '#FFFFFF',
    ruleStroke: '#D5DEE2',
    titleFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    numFont: '"Helvetica", Arial, sans-serif',
  },
  'dark-ink-luxury': {
    pageFill: '#FFFFFF',
    headingFill: '#18181B',
    subtitleFill: '#52525B',
    mutedTextFill: '#71717A',
    accentColor: '#9A7B4F',
    gridStrongStroke: '#18181B',
    gridLineStroke: '#D4D4D8',
    weekendFill: '#f3f4f6',
    weekendTextFill: '#3F3F46',
    headerSurfaceFill: null,
    moodHeaderFill: null,
    tableBackingFill: null,
    ruleStroke: '#D4D4D8',
    titleFont: '"Times", Georgia, serif',
    bodyFont: '"Times", Georgia, serif',
    numFont: '"Helvetica", Arial, sans-serif',
  },
  'coastal-navy': {
    pageFill: '#FFFFFF',
    headingFill: '#1E3A5F',
    subtitleFill: '#475569',
    mutedTextFill: '#64748B',
    accentColor: '#4F7396',
    gridStrongStroke: '#1E3A5F',
    gridLineStroke: '#CBD5E1',
    weekendFill: '#f3f4f6',
    weekendTextFill: '#1E3A5F',
    headerSurfaceFill: '#1E3A5F',
    moodHeaderFill: '#EEF3F8',
    tableBackingFill: null,
    ruleStroke: '#CBD5E1',
    titleFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    numFont: '"Helvetica", Arial, sans-serif',
  },
};

function clampText(text: string, maxChars: number): string {
  const cleaned = text.trim();
  if (cleaned.length <= maxChars) {
    return cleaned;
  }
  return `${cleaned.slice(0, Math.max(1, maxChars - 1)).trimEnd()}…`;
}

export interface HabitTrackerCanvasProps {
  year: number;
  monthIndex: number;
  title: string;
  subtitle: string;
  habits: HabitItem[];
  showSummaryCols: boolean;
  bottomModule: BottomModuleId;
  paper: PaperConfig;
  themeId: ThemeId;
  hostTier?: HostTier;
  sheetWidthClass?: string;
  onRegisterSvg: (pageIndex: number, el: SVGSVGElement | null) => void;
}

export function HabitTrackerCanvas({
  year,
  monthIndex,
  title,
  subtitle,
  habits,
  showSummaryCols,
  bottomModule,
  paper,
  themeId,
  hostTier = 'free',
  sheetWidthClass = 'sheet-fit-letter',
  onRegisterSvg,
}: HabitTrackerCanvasProps) {
  const palette = THEME_PALETTES[themeId];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const showFreeWatermark = hostTier !== 'pro' && !activeTheme.isPro;

  const calendar = useMemo(() => getMonthCalendar(year, monthIndex), [year, monthIndex]);
  const { widthPt, heightPt, marginPt } = paper;

  // Safe inner bounds (36 pt inset on all sides)
  const innerX = marginPt;
  const innerY = marginPt;
  const innerW = widthPt - marginPt * 2;
  const innerH = heightPt - marginPt * 2;
  const innerBottom = innerY + innerH;
  const centerX = widthPt / 2;

  const isLuxury = themeId === 'dark-ink-luxury';
  const isPastel = themeId === 'pastel-dot-journal';
  const isCoastal = themeId === 'coastal-navy';

  // Horizontal content insets (extra inset inside the editorial double-line border)
  const contentPadX = isLuxury ? 14 : isPastel ? 8 : 4;
  const contentX = innerX + contentPadX;
  const contentW = innerW - contentPadX * 2;
  const contentRight = contentX + contentW;

  const footerY = isLuxury ? innerBottom - 13 : innerBottom - 6;

  // Header geometry
  const headerBottomY = isLuxury
    ? innerY + 72
    : isPastel || isCoastal
      ? innerY + 64
      : innerY + 58;

  // Habit grid column geometry
  const summaryColW = showSummaryCols ? 22 : 0;
  const summaryTotalW = summaryColW * 2;
  const habitColW = showSummaryCols
    ? paper.id === 'a4'
      ? isLuxury
        ? 112
        : 118
      : isLuxury
        ? 120
        : 126
    : paper.id === 'a4'
      ? 128
      : 136;

  const daysStartX = contentX + habitColW;
  const daysTotalW = contentW - habitColW - summaryTotalW;
  const dayColW = daysTotalW / calendar.daysInMonth;
  const summaryStartX = daysStartX + daysTotalW;

  // Habit grid vertical geometry
  const gridTopY = headerBottomY + 12;
  const weekdayRowH = 12.5;
  const dayNumRowH = 14.5;
  const gridHeaderH = weekdayRowH + dayNumRowH;

  const maxGridBottomWhenNone = footerY - 22;
  const rowH =
    bottomModule === 'none'
      ? Math.min(
          paper.id === 'a4' ? 35 : 33,
          Math.floor(((maxGridBottomWhenNone - (gridTopY + gridHeaderH)) / MAX_HABITS) * 2) / 2
        )
      : paper.id === 'a4'
        ? 25
        : 23;

  const gridRowsH = MAX_HABITS * rowH;
  const gridH = gridHeaderH + gridRowsH;
  const gridBottomY = gridTopY + gridH;

  // Pad habit list cleanly up to 15 rows (remaining rows render as blank write-in rows)
  const habitRows = useMemo(
    () =>
      Array.from({ length: MAX_HABITS }, (_, idx) => {
        const item = habits[idx];
        return {
          index: idx + 1,
          label: item?.label?.trim() ?? '',
          goal: item?.goal?.trim() ?? '',
        };
      }),
    [habits]
  );

  const filledHabitCount = useMemo(
    () => habitRows.filter((row) => row.label.length > 0).length,
    [habitRows]
  );

  // Dot-grid points for Pastel Dot Journal (pure <circle> vector primitives)
  const dotPoints = useMemo(() => {
    if (!isPastel) {
      return [];
    }
    const step = 18;
    const points: Array<{ cx: number; cy: number }> = [];
    const startX = innerX + 9;
    const endX = innerX + innerW - 7;
    const startY = innerY + 9;
    const endY = innerBottom - 16;

    for (let cy = startY; cy <= endY; cy += step) {
      for (let cx = startX; cx <= endX; cx += step) {
        points.push({ cx: Number(cx.toFixed(2)), cy: Number(cy.toFixed(2)) });
      }
    }
    return points;
  }, [isPastel, innerX, innerY, innerW, innerBottom]);

  // Bottom module vertical boundaries
  const moduleTopY = gridBottomY + 18;
  const moduleMaxBottomY = footerY - 18;

  // Daily Mood Pixel Grid layout coordinates
  const moodGridTopY = moduleTopY + 18;
  const moodNumRowH = 12;
  const moodCellH = 24;
  const moodGridH = moodNumRowH + moodCellH;
  const moodGridBottomY = moodGridTopY + moodGridH;
  const moodLegendTopY = moodGridBottomY + 14;
  const moodNotesLabelY = moodLegendTopY + 34;

  const moodNotesLines = useMemo(() => {
    if (bottomModule !== 'mood-grid') {
      return [];
    }
    const lines: number[] = [];
    const lineSpacing = 21;
    let y = moodNotesLabelY + 18;
    while (y <= moduleMaxBottomY - 2 && lines.length < 5) {
      lines.push(y);
      y += lineSpacing;
    }
    return lines;
  }, [bottomModule, moodNotesLabelY, moduleMaxBottomY]);

  // Monthly Reflection Lines layout coordinates
  const reflectionGap = 18;
  const reflectionHalfW = (contentW - reflectionGap) / 2;
  const reflectionPromptsTopY = moduleTopY + 20;
  const reflectionLineStep = 21;
  const reflectionPromptLineYs = [
    reflectionPromptsTopY + 19,
    reflectionPromptsTopY + 19 + reflectionLineStep,
  ];
  const reflectionNotesLabelY = reflectionPromptLineYs[1] + 22;

  const reflectionNotesLines = useMemo(() => {
    if (bottomModule !== 'reflection-lines') {
      return [];
    }
    const lines: number[] = [];
    let y = reflectionNotesLabelY + 19;
    while (y <= moduleMaxBottomY - 2 && lines.length < 7) {
      lines.push(y);
      y += reflectionLineStep;
    }
    return lines;
  }, [bottomModule, reflectionNotesLabelY, moduleMaxBottomY]);

  const monthYearLabel = `${calendar.monthName} ${calendar.year}`;
  const displayTitle = clampText(title || 'Monthly Habit & Mood Tracker', 46);
  const displaySubtitle = clampText(subtitle, 76);
  const maxHabitChars = showSummaryCols
    ? paper.id === 'a4'
      ? 19
      : 21
    : paper.id === 'a4'
      ? 23
      : 25;

  const aspectClass =
    paper.id === 'a4' ? 'aspect-[595.28/841.89]' : 'aspect-[612/792]';

  return (
    <div
      className={`print-sheet-frame mx-auto shrink-0 overflow-hidden ${aspectClass} ${sheetWidthClass} bg-white shadow-[0_12px_32px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)] ring-1 ring-slate-900/8`}
    >
      <svg
        ref={(el) => onRegisterSvg(0, el)}
        xmlns="http://www.w3.org/2000/svg"
        width={widthPt}
        height={heightPt}
        viewBox={`0 0 ${widthPt} ${heightPt}`}
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-auto block"
        role="img"
        aria-label={`${monthYearLabel} ${displayTitle}`}
      >
        {/* Full-bleed flat paper background */}
        <rect x={0} y={0} width={widthPt} height={heightPt} fill={palette.pageFill} />

        {/* Pastel Dot Journal: pure <circle> vector dot-grid background */}
        {isPastel ? (
          <g>
            {dotPoints.map((pt, idx) => (
              <circle
                key={idx}
                cx={pt.cx}
                cy={pt.cy}
                r={0.65}
                fill="#C7D3D9"
              />
            ))}
          </g>
        ) : null}

        {/* Dark Ink Luxury: editorial double-line border */}
        {isLuxury ? (
          <g>
            <rect
              x={innerX}
              y={innerY}
              width={innerW}
              height={innerH}
              fill="none"
              stroke="#18181B"
              strokeWidth={1.35}
            />
            <rect
              x={innerX + 4}
              y={innerY + 4}
              width={innerW - 8}
              height={innerH - 8}
              fill="none"
              stroke="#9A7B4F"
              strokeWidth={0.55}
            />
          </g>
        ) : null}

        {/* ===================== PAGE HEADER ===================== */}
        {isPastel ? (
          <g>
            <rect
              x={contentX}
              y={innerY + 6}
              width={contentW}
              height={56}
              rx={5}
              fill={palette.headerSurfaceFill ?? '#E8F1EC'}
            />
            <text
              x={contentX + 14}
              y={innerY + 31}
              fill={palette.headingFill}
              fontFamily={palette.titleFont}
              fontSize={18}
              fontWeight={700}
              dominantBaseline="alphabetic"
            >
              {monthYearLabel}
            </text>
            <text
              x={contentRight - 14}
              y={innerY + 29}
              fill={palette.accentColor}
              fontFamily={palette.bodyFont}
              fontSize={9}
              fontWeight={700}
              letterSpacing={0.6}
              textAnchor="end"
              dominantBaseline="alphabetic"
            >
              {displayTitle.toUpperCase()}
            </text>
            {displaySubtitle ? (
              <text
                x={contentX + 14}
                y={innerY + 48}
                fill={palette.subtitleFill}
                fontFamily={palette.bodyFont}
                fontSize={8.5}
                fontWeight={400}
                dominantBaseline="alphabetic"
              >
                {displaySubtitle}
              </text>
            ) : null}
            <text
              x={contentRight - 14}
              y={innerY + 48}
              fill={palette.mutedTextFill}
              fontFamily={palette.numFont}
              fontSize={7.5}
              fontWeight={400}
              textAnchor="end"
              dominantBaseline="alphabetic"
            >
              {`${calendar.daysInMonth} Days`}
            </text>
          </g>
        ) : isLuxury ? (
          <g>
            <text
              x={centerX}
              y={innerY + 24}
              fill={palette.accentColor}
              fontFamily={palette.numFont}
              fontSize={7.5}
              fontWeight={700}
              letterSpacing={1.5}
              textAnchor="middle"
              dominantBaseline="alphabetic"
            >
              {displayTitle.toUpperCase()}
            </text>
            <text
              x={centerX}
              y={innerY + 47}
              fill={palette.headingFill}
              fontFamily={palette.titleFont}
              fontSize={21}
              fontWeight={700}
              textAnchor="middle"
              dominantBaseline="alphabetic"
            >
              {monthYearLabel}
            </text>
            {displaySubtitle ? (
              <text
                x={centerX}
                y={innerY + 61}
                fill={palette.subtitleFill}
                fontFamily={palette.bodyFont}
                fontSize={9}
                fontStyle="italic"
                fontWeight={400}
                textAnchor="middle"
                dominantBaseline="alphabetic"
              >
                {displaySubtitle}
              </text>
            ) : null}
            <line
              x1={contentX}
              y1={headerBottomY}
              x2={contentRight}
              y2={headerBottomY}
              stroke="#18181B"
              strokeWidth={0.9}
            />
            <line
              x1={contentX}
              y1={headerBottomY + 2.2}
              x2={contentRight}
              y2={headerBottomY + 2.2}
              stroke="#9A7B4F"
              strokeWidth={0.45}
            />
          </g>
        ) : isCoastal ? (
          /* Coastal Navy (Pro): bold maritime navy header band with crisp white type */
          <g>
            <rect
              x={contentX}
              y={innerY + 4}
              width={contentW}
              height={58}
              fill={palette.headerSurfaceFill ?? '#1E3A5F'}
            />
            <rect
              x={contentX}
              y={innerY + 59}
              width={contentW}
              height={3}
              fill="#6B8CAE"
            />
            <text
              x={contentX + 14}
              y={innerY + 29}
              fill="#FFFFFF"
              fontFamily={palette.titleFont}
              fontSize={19}
              fontWeight={700}
              dominantBaseline="alphabetic"
            >
              {monthYearLabel}
            </text>
            <text
              x={contentRight - 14}
              y={innerY + 27}
              fill="#CBD8E6"
              fontFamily={palette.bodyFont}
              fontSize={8.8}
              fontWeight={700}
              letterSpacing={0.7}
              textAnchor="end"
              dominantBaseline="alphabetic"
            >
              {displayTitle.toUpperCase()}
            </text>
            {displaySubtitle ? (
              <text
                x={contentX + 14}
                y={innerY + 46}
                fill="#DCE6F0"
                fontFamily={palette.bodyFont}
                fontSize={8.5}
                fontWeight={400}
                dominantBaseline="alphabetic"
              >
                {displaySubtitle}
              </text>
            ) : null}
            <text
              x={contentRight - 14}
              y={innerY + 46}
              fill="#B6CBE0"
              fontFamily={palette.numFont}
              fontSize={7.5}
              fontWeight={400}
              textAnchor="end"
              dominantBaseline="alphabetic"
            >
              {`${calendar.daysInMonth} Days · ${calendar.weekendCount} Weekend Days`}
            </text>
          </g>
        ) : (
          /* Ink Saver (Free): crisp minimalist editorial header */
          <g>
            <text
              x={contentX}
              y={innerY + 24}
              fill={palette.headingFill}
              fontFamily={palette.titleFont}
              fontSize={20}
              fontWeight={700}
              dominantBaseline="alphabetic"
            >
              {monthYearLabel}
            </text>
            <text
              x={contentRight}
              y={innerY + 23}
              fill={palette.headingFill}
              fontFamily={palette.bodyFont}
              fontSize={9.5}
              fontWeight={700}
              textAnchor="end"
              dominantBaseline="alphabetic"
            >
              {displayTitle}
            </text>
            {displaySubtitle ? (
              <text
                x={contentX}
                y={innerY + 42}
                fill={palette.subtitleFill}
                fontFamily={palette.bodyFont}
                fontSize={8.5}
                fontWeight={400}
                dominantBaseline="alphabetic"
              >
                {displaySubtitle}
              </text>
            ) : null}
            <text
              x={contentRight}
              y={innerY + 42}
              fill={palette.mutedTextFill}
              fontFamily={palette.numFont}
              fontSize={7.5}
              fontWeight={400}
              textAnchor="end"
              dominantBaseline="alphabetic"
            >
              {`${calendar.daysInMonth} Days · ${calendar.weekendCount} Weekend Days`}
            </text>
            <line
              x1={contentX}
              y1={headerBottomY}
              x2={contentRight}
              y2={headerBottomY}
              stroke={palette.gridStrongStroke}
              strokeWidth={1.1}
            />
          </g>
        )}

        {/* ===================== HABIT TRACKER GRID ===================== */}
        <g>
          {/* Opaque flat white backing behind grid on Pastel Dot Journal so checkboxes stay crisp */}
          {palette.tableBackingFill ? (
            <rect
              x={contentX}
              y={gridTopY}
              width={contentW}
              height={gridH}
              fill={palette.tableBackingFill}
            />
          ) : null}

          {/* Subtle pastel tint behind column header row in Pastel Dot Journal */}
          {isPastel ? (
            <rect
              x={contentX}
              y={gridTopY}
              width={contentW}
              height={gridHeaderH}
              fill="#F3F7F5"
            />
          ) : null}

          {/* Flat gray weekend column shading (fill="#f3f4f6") behind Sat & Sun columns */}
          {calendar.days.map((dayInfo, idx) => {
            if (!dayInfo.isWeekend) {
              return null;
            }
            const colX = daysStartX + idx * dayColW;
            return (
              <rect
                key={`wknd-habit-${dayInfo.day}`}
                x={Number(colX.toFixed(2))}
                y={gridTopY}
                width={Number(dayColW.toFixed(2))}
                height={gridH}
                fill={palette.weekendFill}
              />
            );
          })}

          {/* Column header labels: Habit / Weekday Initials / Day Numbers / Goal & Done */}
          <text
            x={contentX + 4}
            y={gridTopY + gridHeaderH - 8}
            fill={palette.headingFill}
            fontFamily={palette.numFont}
            fontSize={7.5}
            fontWeight={700}
            letterSpacing={0.6}
            dominantBaseline="alphabetic"
          >
            DAILY HABITS
          </text>

          {calendar.days.map((dayInfo, idx) => {
            const colCenterX = daysStartX + idx * dayColW + dayColW / 2;
            return (
              <g key={`day-head-${dayInfo.day}`}>
                <text
                  x={Number(colCenterX.toFixed(2))}
                  y={gridTopY + 9.2}
                  fill={dayInfo.isWeekend ? palette.weekendTextFill : palette.mutedTextFill}
                  fontFamily={palette.numFont}
                  fontSize={5.8}
                  fontWeight={dayInfo.isWeekend ? 700 : 400}
                  textAnchor="middle"
                  dominantBaseline="alphabetic"
                >
                  {dayInfo.initial}
                </text>
                <text
                  x={Number(colCenterX.toFixed(2))}
                  y={gridTopY + weekdayRowH + 10.5}
                  fill={palette.headingFill}
                  fontFamily={palette.numFont}
                  fontSize={6.6}
                  fontWeight={dayInfo.isWeekend ? 700 : 400}
                  textAnchor="middle"
                  dominantBaseline="alphabetic"
                >
                  {dayInfo.day}
                </text>
              </g>
            );
          })}

          {showSummaryCols ? (
            <g>
              <text
                x={Number((summaryStartX + summaryColW / 2).toFixed(2))}
                y={gridTopY + gridHeaderH - 8}
                fill={palette.headingFill}
                fontFamily={palette.numFont}
                fontSize={6.5}
                fontWeight={700}
                textAnchor="middle"
                dominantBaseline="alphabetic"
              >
                Goal
              </text>
              <text
                x={Number((summaryStartX + summaryColW + summaryColW / 2).toFixed(2))}
                y={gridTopY + gridHeaderH - 8}
                fill={palette.headingFill}
                fontFamily={palette.numFont}
                fontSize={6.5}
                fontWeight={700}
                textAnchor="middle"
                dominantBaseline="alphabetic"
              >
                Done
              </text>
            </g>
          ) : null}

          {/* Horizontal grid lines */}
          {/* Top border of habit grid */}
          <line
            x1={contentX}
            y1={gridTopY}
            x2={contentRight}
            y2={gridTopY}
            stroke={palette.gridStrongStroke}
            strokeWidth={0.85}
          />
          {/* Subtle divider between weekday initials and day numbers */}
          <line
            x1={daysStartX}
            y1={gridTopY + weekdayRowH}
            x2={summaryStartX}
            y2={gridTopY + weekdayRowH}
            stroke={palette.gridLineStroke}
            strokeWidth={0.4}
          />
          {/* Strong rule below header row */}
          <line
            x1={contentX}
            y1={gridTopY + gridHeaderH}
            x2={contentRight}
            y2={gridTopY + gridHeaderH}
            stroke={palette.gridStrongStroke}
            strokeWidth={0.85}
          />

          {/* 15 Habit Rows (filled + clean blank write-in rows) */}
          {habitRows.map((row, rIdx) => {
            const rowTopY = gridTopY + gridHeaderH + rIdx * rowH;
            const rowBottomY = rowTopY + rowH;
            const textBaselineY = rowTopY + rowH / 2 + 2.8;
            const isLastRow = rIdx === MAX_HABITS - 1;

            return (
              <g key={`habit-row-${row.index}`}>
                {/* Quiet row index numeral */}
                <text
                  x={contentX + 4}
                  y={Number(textBaselineY.toFixed(2))}
                  fill={palette.mutedTextFill}
                  fontFamily={palette.numFont}
                  fontSize={6.5}
                  fontWeight={400}
                  dominantBaseline="alphabetic"
                >
                  {String(row.index).padStart(2, '0')}
                </text>

                {/* Habit title (blank rows remain clean for handwriting) */}
                {row.label ? (
                  <text
                    x={contentX + 16}
                    y={Number(textBaselineY.toFixed(2))}
                    fill={palette.headingFill}
                    fontFamily={palette.numFont}
                    fontSize={7.8}
                    fontWeight={400}
                    dominantBaseline="alphabetic"
                  >
                    {clampText(row.label, maxHabitChars)}
                  </text>
                ) : null}

                {/* Optional Goal value inside summary column */}
                {showSummaryCols && row.goal ? (
                  <text
                    x={Number((summaryStartX + summaryColW / 2).toFixed(2))}
                    y={Number(textBaselineY.toFixed(2))}
                    fill={palette.subtitleFill}
                    fontFamily={palette.numFont}
                    fontSize={7.2}
                    fontWeight={400}
                    textAnchor="middle"
                    dominantBaseline="alphabetic"
                  >
                    {row.goal}
                  </text>
                ) : null}

                {/* Horizontal row divider */}
                <line
                  x1={contentX}
                  y1={Number(rowBottomY.toFixed(2))}
                  x2={contentRight}
                  y2={Number(rowBottomY.toFixed(2))}
                  stroke={isLastRow ? palette.gridStrongStroke : palette.gridLineStroke}
                  strokeWidth={isLastRow ? 0.85 : 0.45}
                />
              </g>
            );
          })}

          {/* Vertical grid lines (minimalist: crisp divider after Habit col, hairline day dividers, summary dividers) */}
          <line
            x1={daysStartX}
            y1={gridTopY}
            x2={daysStartX}
            y2={gridBottomY}
            stroke={palette.gridStrongStroke}
            strokeWidth={0.7}
          />
          {calendar.days.map((dayInfo, idx) => {
            if (idx === 0) {
              return null;
            }
            const x = Number((daysStartX + idx * dayColW).toFixed(2));
            return (
              <line
                key={`v-day-${dayInfo.day}`}
                x1={x}
                y1={gridTopY}
                x2={x}
                y2={gridBottomY}
                stroke={palette.gridLineStroke}
                strokeWidth={0.42}
              />
            );
          })}

          {showSummaryCols ? (
            <g>
              <line
                x1={Number(summaryStartX.toFixed(2))}
                y1={gridTopY}
                x2={Number(summaryStartX.toFixed(2))}
                y2={gridBottomY}
                stroke={palette.gridStrongStroke}
                strokeWidth={0.7}
              />
              <line
                x1={Number((summaryStartX + summaryColW).toFixed(2))}
                y1={gridTopY}
                x2={Number((summaryStartX + summaryColW).toFixed(2))}
                y2={gridBottomY}
                stroke={palette.gridLineStroke}
                strokeWidth={0.45}
              />
              <line
                x1={Number(contentRight.toFixed(2))}
                y1={gridTopY}
                x2={Number(contentRight.toFixed(2))}
                y2={gridBottomY}
                stroke={palette.gridStrongStroke}
                strokeWidth={0.65}
              />
            </g>
          ) : (
            <line
              x1={Number(contentRight.toFixed(2))}
              y1={gridTopY}
              x2={Number(contentRight.toFixed(2))}
              y2={gridBottomY}
              stroke={palette.gridStrongStroke}
              strokeWidth={0.65}
            />
          )}
        </g>

        {/* ===================== BOTTOM MODULE ===================== */}
        {bottomModule === 'mood-grid' ? (
          <g>
            {/* Module Header */}
            {isPastel || isCoastal ? (
              <rect
                x={contentX}
                y={moduleTopY - 2}
                width={contentW}
                height={17}
                rx={isPastel ? 3 : 0}
                fill={palette.moodHeaderFill ?? '#F6E9E8'}
              />
            ) : null}
            <text
              x={isPastel || isCoastal ? contentX + 8 : contentX}
              y={moduleTopY + 10}
              fill={palette.headingFill}
              fontFamily={palette.numFont}
              fontSize={7.8}
              fontWeight={700}
              letterSpacing={0.7}
              dominantBaseline="alphabetic"
            >
              DAILY MOOD PIXEL GRID
            </text>
            <text
              x={isPastel || isCoastal ? contentRight - 8 : contentRight}
              y={moduleTopY + 10}
              fill={palette.mutedTextFill}
              fontFamily={palette.numFont}
              fontSize={7}
              fontWeight={400}
              textAnchor="end"
              dominantBaseline="alphabetic"
            >
              Shade one pixel daily using the 5-level mood key below
            </text>

            {/* Aligned Single-Row Daily Mood Pixel Grid */}
            {palette.tableBackingFill ? (
              <rect
                x={contentX}
                y={moodGridTopY}
                width={contentW}
                height={moodGridH}
                fill={palette.tableBackingFill}
              />
            ) : null}

            {/* Weekend shading inside mood grid (aligned column-for-column with habits above) */}
            {calendar.days.map((dayInfo, idx) => {
              if (!dayInfo.isWeekend) {
                return null;
              }
              const colX = daysStartX + idx * dayColW;
              return (
                <rect
                  key={`wknd-mood-${dayInfo.day}`}
                  x={Number(colX.toFixed(2))}
                  y={moodGridTopY}
                  width={Number(dayColW.toFixed(2))}
                  height={moodGridH}
                  fill={palette.weekendFill}
                />
              );
            })}

            {/* Left label inside aligned mood row */}
            <text
              x={contentX + 4}
              y={moodGridTopY + moodNumRowH + 14.5}
              fill={palette.headingFill}
              fontFamily={palette.numFont}
              fontSize={7.8}
              fontWeight={700}
              dominantBaseline="alphabetic"
            >
              Daily Mood
            </text>

            {/* Aligned day numbers 1..N above mood pixel cells */}
            {calendar.days.map((dayInfo, idx) => {
              const colCenterX = daysStartX + idx * dayColW + dayColW / 2;
              return (
                <text
                  key={`mood-day-${dayInfo.day}`}
                  x={Number(colCenterX.toFixed(2))}
                  y={moodGridTopY + 8.8}
                  fill={dayInfo.isWeekend ? palette.weekendTextFill : palette.mutedTextFill}
                  fontFamily={palette.numFont}
                  fontSize={5.8}
                  fontWeight={dayInfo.isWeekend ? 700 : 400}
                  textAnchor="middle"
                  dominantBaseline="alphabetic"
                >
                  {dayInfo.day}
                </text>
              );
            })}

            {/* Right summary cell if Goal/Done columns are active */}
            {showSummaryCols ? (
              <text
                x={Number((summaryStartX + summaryTotalW / 2).toFixed(2))}
                y={moodGridTopY + 8.8}
                fill={palette.mutedTextFill}
                fontFamily={palette.numFont}
                fontSize={5.8}
                fontWeight={700}
                textAnchor="middle"
                dominantBaseline="alphabetic"
              >
                Avg
              </text>
            ) : null}

            {/* Mood grid horizontal borders */}
            <line
              x1={contentX}
              y1={moodGridTopY}
              x2={contentRight}
              y2={moodGridTopY}
              stroke={palette.gridStrongStroke}
              strokeWidth={0.8}
            />
            <line
              x1={daysStartX}
              y1={moodGridTopY + moodNumRowH}
              x2={contentRight}
              y2={moodGridTopY + moodNumRowH}
              stroke={palette.gridLineStroke}
              strokeWidth={0.45}
            />
            <line
              x1={contentX}
              y1={moodGridBottomY}
              x2={contentRight}
              y2={moodGridBottomY}
              stroke={palette.gridStrongStroke}
              strokeWidth={0.8}
            />

            {/* Mood grid vertical borders aligned with habit grid */}
            <line
              x1={daysStartX}
              y1={moodGridTopY}
              x2={daysStartX}
              y2={moodGridBottomY}
              stroke={palette.gridStrongStroke}
              strokeWidth={0.7}
            />
            {calendar.days.map((dayInfo, idx) => {
              if (idx === 0) {
                return null;
              }
              const x = Number((daysStartX + idx * dayColW).toFixed(2));
              return (
                <line
                  key={`v-mood-${dayInfo.day}`}
                  x1={x}
                  y1={moodGridTopY}
                  x2={x}
                  y2={moodGridBottomY}
                  stroke={palette.gridLineStroke}
                  strokeWidth={0.42}
                />
              );
            })}
            {showSummaryCols ? (
              <line
                x1={Number(summaryStartX.toFixed(2))}
                y1={moodGridTopY}
                x2={Number(summaryStartX.toFixed(2))}
                y2={moodGridBottomY}
                stroke={palette.gridStrongStroke}
                strokeWidth={0.7}
              />
            ) : null}
            <line
              x1={Number(contentRight.toFixed(2))}
              y1={moodGridTopY}
              x2={Number(contentRight.toFixed(2))}
              y2={moodGridBottomY}
              stroke={palette.gridStrongStroke}
              strokeWidth={0.65}
            />

            {/* 5-Level Mood Legend */}
            {palette.tableBackingFill ? (
              <rect
                x={contentX}
                y={moodLegendTopY - 4}
                width={contentW}
                height={22}
                rx={3}
                fill="#FFFFFF"
              />
            ) : null}
            <text
              x={contentX + 4}
              y={moodLegendTopY + 9.5}
              fill={palette.mutedTextFill}
              fontFamily={palette.numFont}
              fontSize={7}
              fontWeight={700}
              letterSpacing={0.5}
              dominantBaseline="alphabetic"
            >
              MOOD KEY
            </text>
            {MOOD_LEVELS.map((level, idx) => {
              const legendStartX = contentX + 68;
              const slotW = (contentW - 72) / MOOD_LEVELS.length;
              const itemX = legendStartX + idx * slotW;
              const swatchFill = isPastel
                ? level.pastelFill
                : isLuxury
                  ? level.luxuryFill
                  : isCoastal
                    ? level.coastalFill
                    : level.inkSaverFill;

              return (
                <g key={level.label}>
                  <rect
                    x={Number(itemX.toFixed(2))}
                    y={moodLegendTopY + 1}
                    width={10.5}
                    height={10.5}
                    rx={1.5}
                    fill={swatchFill}
                    stroke={palette.gridStrongStroke}
                    strokeWidth={0.65}
                  />
                  <text
                    x={Number((itemX + 15).toFixed(2))}
                    y={moodLegendTopY + 9.2}
                    fill={palette.headingFill}
                    fontFamily={palette.numFont}
                    fontSize={7.6}
                    fontWeight={400}
                    dominantBaseline="alphabetic"
                  >
                    {level.label}
                  </text>
                </g>
              );
            })}

            {/* Balanced Monthly Notes lines below Mood Legend */}
            {moodNotesLines.length > 0 ? (
              <g>
                <text
                  x={contentX}
                  y={moodNotesLabelY}
                  fill={palette.mutedTextFill}
                  fontFamily={palette.numFont}
                  fontSize={7.2}
                  fontWeight={700}
                  letterSpacing={0.6}
                  dominantBaseline="alphabetic"
                >
                  MONTHLY NOTES &amp; HIGHLIGHTS
                </text>
                {moodNotesLines.map((lineY, idx) => (
                  <line
                    key={`mood-note-${idx}`}
                    x1={contentX}
                    y1={lineY}
                    x2={contentRight}
                    y2={lineY}
                    stroke={palette.ruleStroke}
                    strokeWidth={0.55}
                  />
                ))}
              </g>
            ) : null}
          </g>
        ) : bottomModule === 'reflection-lines' ? (
          <g>
            {/* Monthly Reflection Lines Module */}
            {isPastel || isCoastal ? (
              <rect
                x={contentX}
                y={moduleTopY - 2}
                width={contentW}
                height={17}
                rx={isPastel ? 3 : 0}
                fill={palette.moodHeaderFill ?? '#F6E9E8'}
              />
            ) : null}
            <text
              x={isPastel || isCoastal ? contentX + 8 : contentX}
              y={moduleTopY + 10}
              fill={palette.headingFill}
              fontFamily={palette.numFont}
              fontSize={7.8}
              fontWeight={700}
              letterSpacing={0.7}
              dominantBaseline="alphabetic"
            >
              MONTHLY REFLECTION
            </text>
            {!isPastel && !isCoastal ? (
              <line
                x1={contentX}
                y1={moduleTopY + 14.5}
                x2={contentRight}
                y2={moduleTopY + 14.5}
                stroke={palette.gridStrongStroke}
                strokeWidth={0.7}
              />
            ) : null}

            {/* Two-column guided prompts: Biggest Win & Next Month Focus */}
            <text
              x={contentX}
              y={reflectionPromptsTopY + 8}
              fill={palette.mutedTextFill}
              fontFamily={palette.numFont}
              fontSize={7}
              fontWeight={700}
              letterSpacing={0.5}
              dominantBaseline="alphabetic"
            >
              BIGGEST WIN
            </text>
            <text
              x={Number((contentX + reflectionHalfW + reflectionGap).toFixed(2))}
              y={reflectionPromptsTopY + 8}
              fill={palette.mutedTextFill}
              fontFamily={palette.numFont}
              fontSize={7}
              fontWeight={700}
              letterSpacing={0.5}
              dominantBaseline="alphabetic"
            >
              NEXT MONTH FOCUS
            </text>

            {reflectionPromptLineYs.map((lineY, idx) => (
              <g key={`refl-prompt-${idx}`}>
                <line
                  x1={contentX}
                  y1={lineY}
                  x2={Number((contentX + reflectionHalfW).toFixed(2))}
                  y2={lineY}
                  stroke={palette.ruleStroke}
                  strokeWidth={0.55}
                />
                <line
                  x1={Number((contentX + reflectionHalfW + reflectionGap).toFixed(2))}
                  y1={lineY}
                  x2={contentRight}
                  y2={lineY}
                  stroke={palette.ruleStroke}
                  strokeWidth={0.55}
                />
              </g>
            ))}

            {/* Full-width reflection & gratitude lines */}
            {reflectionNotesLines.length > 0 ? (
              <g>
                <text
                  x={contentX}
                  y={reflectionNotesLabelY}
                  fill={palette.mutedTextFill}
                  fontFamily={palette.numFont}
                  fontSize={7}
                  fontWeight={700}
                  letterSpacing={0.5}
                  dominantBaseline="alphabetic"
                >
                  NOTES &amp; GRATITUDE
                </text>
                {reflectionNotesLines.map((lineY, idx) => (
                  <line
                    key={`refl-note-${idx}`}
                    x1={contentX}
                    y1={lineY}
                    x2={contentRight}
                    y2={lineY}
                    stroke={palette.ruleStroke}
                    strokeWidth={0.55}
                  />
                ))}
              </g>
            ) : null}
          </g>
        ) : null}

        {/* ===================== FOOTER & CONDITIONAL WATERMARK ===================== */}
        <text
          x={contentX}
          y={footerY}
          fill={palette.mutedTextFill}
          fontFamily={palette.numFont}
          fontSize={7.2}
          fontWeight={400}
          dominantBaseline="alphabetic"
        >
          {`${monthYearLabel} · ${paper.shortLabel}`}
        </text>

        {showFreeWatermark ? (
          <text
            x={centerX}
            y={footerY}
            fill="#9CA3AF"
            fontFamily={palette.numFont}
            fontSize={7.5}
            fontWeight={400}
            letterSpacing={0.35}
            textAnchor="middle"
            dominantBaseline="alphabetic"
          >
            PrintReadyTool.com
          </text>
        ) : null}

        <text
          x={contentRight}
          y={footerY}
          fill={palette.mutedTextFill}
          fontFamily={palette.numFont}
          fontSize={7.2}
          fontWeight={400}
          textAnchor="end"
          dominantBaseline="alphabetic"
        >
          {`${filledHabitCount > 0 ? `${filledHabitCount} / ${MAX_HABITS} Habits` : `${MAX_HABITS} Blank Rows`} · ${calendar.daysInMonth} Days`}
        </text>
      </svg>
    </div>
  );
}
