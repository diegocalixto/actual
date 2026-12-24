import React, { useId, useState } from 'react';
import type { PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';

import { Amount } from '#components/kit/Amount';
import { PrivacyFilter } from '#components/PrivacyFilter';
import { formatDay, formatMoneyShort } from '#insights/format';
import type { FlowDay } from '#insights/monthFlow';

/** The plot's own units: it is stretched to whatever width it is given. */
const WIDTH = 1000;
const HEIGHT = 400;

/** Receipts are green, spending coral, and what is left between them blue. */
const SERIES = [
  { key: 'income', color: '#3ad07f' },
  { key: 'spending', color: '#f2645f' },
  { key: 'result', color: '#4d9bf5' },
] as const;

/**
 * The month as it unfolded: what came in, what went out and what stayed, each
 * day the total so far. Pointing at a day puts its figures beside the three
 * names and its date under the line, so nothing floats over what it explains.
 */
export function FlowChart({ days }: { days: readonly FlowDay[] }) {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [pointed, setPointed] = useState<number | null>(null);
  const last = days.length - 1;
  const active = Math.min(pointed ?? last, last);
  const plotHeight = isNarrowWidth ? 190 : 300;

  const { max, min, ticks } = scaleOf(days);
  const toX = (index: number) => (index / Math.max(1, last)) * WIDTH;
  const toY = (value: number) => ((max - value) / (max - min)) * HEIGHT;
  const label = {
    income: t('Entrou'),
    spending: t('Saiu'),
    result: days[active].result < 0 ? t('Faltou') : t('Sobrou'),
  };

  const point = (event: PointerEvent) => {
    const box = event.currentTarget.getBoundingClientRect();
    const share = (event.clientX - box.left) / box.width;
    setPointed(Math.max(0, Math.min(last, Math.round(share * last))));
  };

  return (
    <View style={{ flexShrink: 0, gap: 16 }}>
      <View
        style={{
          flexDirection: 'row',
          gap: isNarrowWidth ? 16 : 28,
          minHeight: 22,
          padding: '0 4px',
          fontSize: 14,
        }}
      >
        {SERIES.map(({ key, color }) => (
          <View
            key={key}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
          >
            <View
              aria-hidden="true"
              style={{
                width: 10,
                height: 10,
                flexShrink: 0,
                borderRadius: 999,
                backgroundColor: color,
              }}
            />
            <Text style={{ color: 'var(--dfl-text-2)' }}>{label[key]}</Text>
            {pointed !== null && (
              <Amount
                value={Math.abs(days[active][key])}
                isBare
                isShort
                style={{ fontWeight: 650 }}
              />
            )}
          </View>
        ))}
      </View>

      <View style={{ position: 'relative' }}>
        <svg
          aria-hidden="true"
          focusable="false"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          style={{
            display: 'block',
            width: '100%',
            height: plotHeight,
            overflow: 'visible',
            // A finger dragged across reads the days; dragged down, it still
            // scrolls the page.
            touchAction: 'pan-y',
          }}
          onPointerDown={point}
          onPointerMove={point}
          onPointerLeave={event => {
            // A finger that lifts has only finished pointing.
            if (event.pointerType === 'mouse') {
              setPointed(null);
            }
          }}
        >
          <defs>
            {SERIES.map(({ key, color }) => (
              <linearGradient
                key={key}
                id={`${id}-${key}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0" stopColor={color} stopOpacity="0.3" />
                <stop offset="1" stopColor={color} stopOpacity="0" />
              </linearGradient>
            ))}
          </defs>
          {ticks.map(tick => (
            <line
              key={tick}
              x1="0"
              x2={WIDTH}
              y1={toY(tick)}
              y2={toY(tick)}
              stroke={tick === 0 ? 'var(--dfl-line-strong)' : 'var(--dfl-line)'}
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <line
            x1={toX(active)}
            x2={toX(active)}
            y1="0"
            y2={HEIGHT}
            stroke="rgba(170, 200, 240, 0.35)"
            strokeDasharray="4 4"
            vectorEffect="non-scaling-stroke"
          />
          {SERIES.map(({ key, color }) => {
            const line = smoothLine(
              days.map((day, index) => ({ x: toX(index), y: toY(day[key]) })),
            );
            return (
              <g key={key}>
                <path
                  d={`${line}L${toX(last)} ${toY(0)}L0 ${toY(0)}Z`}
                  fill={`url(#${id}-${key})`}
                />
                <path
                  d={line}
                  fill="none"
                  stroke={color}
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            );
          })}
        </svg>
        {/* Outside the drawing, which is stretched and would flatten them. */}
        {SERIES.map(({ key, color }) => (
          <View
            key={key}
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: `${(toX(active) / WIDTH) * 100}%`,
              top: `${(toY(days[active][key]) / HEIGHT) * 100}%`,
              width: 13,
              height: 13,
              margin: '-6.5px 0 0 -6.5px',
              borderRadius: 999,
              border: `3px solid ${color}`,
              backgroundColor: '#ffffff',
              pointerEvents: 'none',
            }}
          />
        ))}
        {ticks
          .filter(tick => tick !== 0)
          .map(tick => (
            <Text
              key={tick}
              style={{
                position: 'absolute',
                left: 4,
                top: `${(toY(tick) / HEIGHT) * 100}%`,
                marginTop: 4,
                fontSize: 12,
                lineHeight: 1,
                color: 'var(--dfl-text-3)',
                pointerEvents: 'none',
              }}
            >
              <PrivacyFilter>{formatMoneyShort(tick)}</PrivacyFilter>
            </Text>
          ))}
      </View>

      {/* The first day and the last, or the one pointed at, under its line. */}
      <View
        style={{
          position: 'relative',
          height: 18,
          margin: '0 4px',
          fontSize: 13.5,
          color: 'var(--dfl-text-3)',
        }}
      >
        {/* On the first of the month the two are one. */}
        {[...new Set(pointed === null ? [0, last] : [active])].map(index => {
          const share = index / Math.max(1, last);
          return (
            <Text
              key={index}
              style={{
                position: 'absolute',
                left: `${share * 100}%`,
                transform: `translateX(${-share * 100}%)`,
                whiteSpace: 'nowrap',
                ...(pointed !== null && {
                  fontWeight: 650,
                  color: 'var(--dfl-text)',
                }),
              }}
            >
              {formatDay(days[index].day)}
            </Text>
          );
        })}
      </View>
    </View>
  );
}

/** With nothing in the month yet, any ceiling will do. */
const EMPTY_CEILING = 10_000;

/** A round figure above the highest line, half of it, zero, and below. */
function scaleOf(days: readonly FlowDay[]) {
  const peak = Math.max(
    EMPTY_CEILING,
    ...days.flatMap(({ income, spending }) => [income, spending]),
  );
  const magnitude = 10 ** Math.floor(Math.log10(peak));
  const max = Math.ceil((peak * 1.1) / magnitude) * magnitude;
  const lowest = Math.min(0, ...days.map(({ result }) => result));
  const half = max / 2;
  const min = lowest < 0 ? -Math.ceil(-lowest / half) * half : 0;
  const ticks: number[] = [];
  for (let tick = max; tick >= min; tick -= half) {
    ticks.push(tick);
  }
  return { max, min, ticks };
}

type Point = { x: number; y: number };

/** Catmull-Rom through every point, as cubic Béziers. */
function smoothLine(points: readonly Point[]): string {
  const [start] = points;
  let line = `M${start.x} ${start.y}`;
  for (let index = 0; index < points.length - 1; index++) {
    const from = points[index];
    const to = points[index + 1];
    const before = points[index - 1] ?? from;
    const after = points[index + 2] ?? to;
    line += `C${from.x + (to.x - before.x) / 6} ${from.y + (to.y - before.y) / 6} ${to.x - (after.x - from.x) / 6} ${to.y - (after.y - from.y) / 6} ${to.x} ${to.y}`;
  }
  return line;
}
