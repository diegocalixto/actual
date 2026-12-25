import React, { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { SvgPencil1 } from '@actual-app/components/icons/v2';
import { Text } from '@actual-app/components/text';
import { TextOneLine } from '@actual-app/components/text-one-line';
import { View } from '@actual-app/components/view';
import { css } from '@emotion/css';

import { FinancialText } from '#components/FinancialText';
import { CategoryTile } from '#components/kit/IconTile';
import { LineIcon } from '#components/kit/LineIcon';
import { PrivacyFilter } from '#components/PrivacyFilter';
import {
  fittedFontSize,
  formatDigits,
  parseDigits,
} from '#components/v2lab/LabStyle';
import { usePrivacyMode } from '#hooks/usePrivacyMode';
import { formatPlain } from '#insights/format';

import type {
  Envelope,
  EnvelopeActions,
  EnvelopeActionsIntent,
} from './envelope';

const AMOUNT_COLUMN = 112;
const ACTIONS_COLUMN = 34;
const ROW_GAP = 18;
const AMOUNT_SIZE = 16;

/**
 * The size a money column is set at: the design's, or what its longest figure
 * fits at. One for the whole column, so the digits keep lining up.
 */
function columnSize(figures: readonly number[]): string {
  return fittedFontSize({
    designSize: `${AMOUNT_SIZE}px`,
    // Two points to spare: a field cuts a line that comes out longer.
    room: '100cqi - 2px',
    floor: '10px',
    figures: figures.map(figure => formatPlain(figure)),
  });
}

/** The plan, category by category: each limit is changed in place. */
export function EnvelopeTable({
  envelopes,
  onBudgetedChange,
  actions,
}: {
  envelopes: readonly Envelope[];
  onBudgetedChange: (envelopeId: string, amount: number) => void;
  actions: EnvelopeActions;
}) {
  const { t } = useTranslation();
  const sizes = {
    budgeted: columnSize(envelopes.map(({ budgeted }) => budgeted)),
    spent: columnSize(envelopes.map(({ spent }) => spent)),
    available: columnSize(envelopes.map(({ available }) => available)),
  };

  return (
    <>
      <View
        style={{
          flexDirection: 'row',
          gap: ROW_GAP,
          padding: '6px 12px 8px',
          fontSize: 13.5,
          fontWeight: 600,
          color: 'var(--dfl-text-3)',
        }}
      >
        <View style={{ flex: 1 }} />
        {[t('Planejado'), t('Gasto'), t('Sobra')].map(label => (
          <Text
            key={label}
            style={{
              flex: `0 0 ${AMOUNT_COLUMN}px`,
              padding: '0 8px',
              textAlign: 'right',
            }}
          >
            {label}
          </Text>
        ))}
        <View style={{ flex: `0 0 ${ACTIONS_COLUMN}px` }} />
      </View>
      {envelopes.map(envelope => (
        <Row
          key={envelope.id}
          envelope={envelope}
          sizes={sizes}
          onBudgetedChange={onBudgetedChange}
          actions={actions}
        />
      ))}
    </>
  );
}

/** The pencil beside a name: quiet until the row is pointed at. */
const HINT_CLASS = css({
  flexShrink: 0,
  color: 'var(--dfl-text-3)',
  opacity: 0,
  transition: 'opacity 120ms ease',
});

const ROW_CLASS = css({
  '&:hover': { backgroundColor: 'var(--dfl-inset)' },
  [`&:hover .${HINT_CLASS}, &:focus-within .${HINT_CLASS}`]: { opacity: 1 },
});

const NAME_CLASS = css({
  // The padding is given back by the margin, so the name stays in line.
  maxWidth: 'calc(100% + 16px)',
  minWidth: 0,
  minHeight: 34,
  justifyContent: 'flex-start',
  gap: 7,
  padding: '0 8px',
  margin: '0 -8px',
  borderRadius: 10,
  '&[data-hovered], &[data-pressed]': { backgroundColor: 'var(--dfl-inset)' },
});

function Row({
  envelope,
  sizes,
  onBudgetedChange,
  actions,
}: {
  envelope: Envelope;
  sizes: { budgeted: string; spent: string; available: string };
  onBudgetedChange: (envelopeId: string, amount: number) => void;
  actions: EnvelopeActions;
}) {
  const { t } = useTranslation();
  const arrowRef = useRef<HTMLButtonElement | null>(null);
  const nameRef = useRef<HTMLButtonElement | null>(null);
  // Drawn only while open, so each opening starts from what was asked for.
  const [intent, setIntent] = useState<EnvelopeActionsIntent | null>(null);
  const { id, name, budgeted, spent, available, hasNoLimit } = envelope;

  return (
    <View
      className={ROW_CLASS}
      style={{
        flexShrink: 0,
        flexDirection: 'row',
        alignItems: 'center',
        gap: ROW_GAP,
        padding: '9px 12px',
        borderRadius: 18,
      }}
    >
      <CategoryTile id={id} name={name} size={46} />
      {/* The one column that gives: a long name is cut before a figure is. */}
      <View style={{ flex: '0 1 240px', minWidth: 120 }}>
        <Button
          ref={nameRef}
          variant="bare"
          aria-label={t('Rename category {{name}}', { name })}
          onPress={() => setIntent('rename')}
          className={NAME_CLASS}
        >
          <TextOneLine
            data-testid="category-name"
            style={{ minWidth: 0, fontSize: 16, fontWeight: 600 }}
          >
            {name}
          </TextOneLine>
          <SvgPencil1
            aria-hidden="true"
            className={HINT_CLASS}
            width={12}
            height={12}
          />
        </Button>
      </View>
      <View style={{ flex: 1, minWidth: 40 }}>
        <Bar budgeted={budgeted} spent={spent} hasNoLimit={hasNoLimit} />
      </View>
      <PlanField
        value={budgeted}
        size={sizes.budgeted}
        label={t('Planejado para {{name}}', { name })}
        onCommit={amount => onBudgetedChange(id, amount)}
      />
      <Figure size={sizes.spent}>
        <PrivacyFilter>{formatPlain(spent)}</PrivacyFilter>
      </Figure>
      <Figure
        size={sizes.available}
        color={
          hasNoLimit || available === 0
            ? 'var(--dfl-text-3)'
            : available > 0
              ? 'var(--dfl-positive)'
              : 'var(--dfl-negative)'
        }
      >
        {hasNoLimit ? (
          '—'
        ) : (
          <PrivacyFilter>{formatPlain(available)}</PrivacyFilter>
        )}
      </Figure>
      <Button
        ref={arrowRef}
        variant="bare"
        aria-label={t('Ações da categoria {{name}}', { name })}
        onPress={() => setIntent(intent === 'actions' ? null : 'actions')}
        className={css({
          flex: `0 0 ${ACTIONS_COLUMN}px`,
          height: 34,
          padding: 0,
          borderRadius: 999,
          color: 'var(--dfl-text-3)',
        })}
      >
        <LineIcon name="next" size={18} weight={2.4} />
      </Button>
      {intent !== null &&
        actions({
          envelopeId: id,
          triggerRef: intent === 'rename' ? nameRef : arrowRef,
          intent,
          onClose: () => setIntent(null),
        })}
    </View>
  );
}

/** How much of the limit is gone; coral, and full, once it is past. */
function Bar({
  budgeted,
  spent,
  hasNoLimit,
}: Pick<Envelope, 'budgeted' | 'spent' | 'hasNoLimit'>) {
  const share =
    budgeted > 0 ? spent / budgeted : spent > 0 && !hasNoLimit ? 2 : 0;
  return (
    <View
      aria-hidden="true"
      style={{
        height: 7,
        overflow: 'hidden',
        borderRadius: 999,
        backgroundColor: 'rgba(140, 172, 210, 0.16)',
      }}
    >
      <View
        style={{
          width: `${Math.min(1, Math.max(0, share)) * 100}%`,
          height: '100%',
          borderRadius: 999,
          backgroundColor:
            share > 1 ? 'var(--dfl-negative)' : 'var(--dfl-hue-violet)',
        }}
      />
    </View>
  );
}

const FIGURE_STYLE = {
  fontWeight: 600,
  letterSpacing: -0.2,
  textAlign: 'right',
  whiteSpace: 'nowrap',
} as const;

function Figure({
  size,
  color = 'var(--dfl-text)',
  children,
}: {
  size: string;
  color?: string;
  children: ReactNode;
}) {
  return (
    <View
      style={{
        flex: `0 0 ${AMOUNT_COLUMN}px`,
        padding: '4px 8px',
        // The cell's width is what its line is fitted to.
        containerType: 'inline-size',
      }}
    >
      <FinancialText
        style={{
          ...FIGURE_STYLE,
          display: 'block',
          fontSize: [`${AMOUNT_SIZE}px`, size],
          color,
        }}
      >
        {children}
      </FinancialText>
    </View>
  );
}

/**
 * Under privacy mode the field follows the app's own rule for one: hidden at
 * rest, readable while pointed at or written in. It cannot sit behind
 * `PrivacyFilter`, which remounts what it wraps and would take its focus.
 */
const PRIVATE_CLASS = css({
  '&:not(:focus):not(:hover)': { fontFamily: 'Redacted Script' },
});

/** The limit: it looks like a figure until it is pressed, and is a field. */
function PlanField({
  value,
  size,
  label,
  onCommit,
}: {
  value: number;
  size: string;
  /** Whose limit this is. */
  label: string;
  onCommit: (amount: number) => void;
}) {
  const [draft, setDraft] = useState(() => formatDigits(value));
  const [isEditing, setIsEditing] = useState(false);
  // Escape leaves by blurring, and a blur commits: this is how that commit
  // knows that what was typed is to be forgotten.
  const isAbandoned = useRef(false);
  const isPrivate = usePrivacyMode();
  const { isNarrowWidth } = useResponsive();

  useEffect(() => {
    if (!isEditing) {
      setDraft(formatDigits(value));
    }
  }, [value, isEditing]);

  const commit = () => {
    setIsEditing(false);
    const parsed = isAbandoned.current ? null : parseDigits(draft);
    isAbandoned.current = false;
    if (parsed !== null && parsed !== value) {
      onCommit(parsed);
    } else {
      setDraft(formatDigits(value));
    }
  };

  return (
    <View
      style={{
        flex: `0 0 ${AMOUNT_COLUMN}px`,
        padding: '6px 8px',
        borderRadius: 10,
        backgroundColor: isEditing ? 'rgba(6, 10, 18, 0.85)' : 'transparent',
        boxShadow: isEditing ? '0 0 0 2px var(--kit-accent)' : undefined,
        containerType: 'inline-size',
      }}
    >
      <input
        value={draft}
        aria-label={label}
        inputMode="decimal"
        className={isPrivate && !isNarrowWidth ? PRIVATE_CLASS : undefined}
        onFocus={event => {
          setIsEditing(true);
          event.currentTarget.select();
        }}
        onChange={event => setDraft(event.currentTarget.value)}
        onBlur={commit}
        onKeyDown={event => {
          if (event.key === 'Enter') {
            event.currentTarget.blur();
          }
          if (event.key === 'Escape') {
            isAbandoned.current = true;
            event.currentTarget.blur();
          }
        }}
        style={{
          ...FIGURE_STYLE,
          width: '100%',
          padding: 0,
          border: 0,
          outline: 'none',
          fontSize: size,
          // So the field keeps its height in the redaction face.
          lineHeight: '19px',
          fontVariantNumeric: 'tabular-nums',
          color: value === 0 ? 'var(--dfl-text-3)' : 'var(--dfl-text)',
          backgroundColor: 'transparent',
        }}
      />
    </View>
  );
}
