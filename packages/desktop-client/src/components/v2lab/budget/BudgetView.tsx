import React from 'react';
import type { ReactNode, RefObject } from 'react';
import { Trans } from 'react-i18next';

import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';

import { PlanNudge } from '#components/budget/PlanNudge';
import { LabSection } from '#components/v2lab/LabPanel';
import { MonthChip } from '#components/v2lab/MonthChip';

import { BudgetBand } from './BudgetBand';
import { BudgetEnvelopes } from './BudgetEnvelopes';
import type { LabEnvelope } from './budgetTypes';

/**
 * Re-exported so consumers outside this folder can reach them: the modules that
 * declare these are `.ts`, the `#components/*` subpath only resolves `.tsx`,
 * and parent-relative imports are banned by lint. This file is the folder's
 * door — the production Budget imports its types from here.
 */
export type { LabEnvelope } from './budgetTypes';
export type { BudgetHue } from './budgetTokens';

/**
 * The approved Budget, as one composition: the month's plan, and the plan
 * itself, category by category. It reads no data — everything arrives as
 * props, and the tokens it paints with come from whichever class the caller
 * has already put on an ancestor.
 *
 * Beside the list there used to be a column of standing advice and of recent
 * transactions. Neither was about the plan, and the second is Início's.
 */

/**
 * How a row's trailing control behaves: it renders the caller's own action
 * surface, anchored to the trigger it is handed. Absent omits the control.
 */
export type EnvelopeActions = (args: {
  envelopeId: string;
  /** Whatever was pressed: the chevron, or the name. */
  triggerRef: RefObject<HTMLButtonElement | null>;
  /** The chevron asks for the row's actions; the name, for a rename. */
  intent: EnvelopeActionsIntent;
  isOpen: boolean;
  onClose: () => void;
}) => ReactNode;

export type EnvelopeActionsIntent = 'actions' | 'rename';

export type BudgetViewData = {
  /** Income for the month. `null` while the cell has not resolved. */
  income: number | null;
  /** The engine's own "to budget" cell. `null` ⇒ the metric is omitted. */
  toDistribute: number | null;
  /**
   * The month's whole plan and whole spend, from the engine's own totals.
   *
   * The band speaks for the month, so it prefers these over a sum of the rows:
   * a hidden category still holds budget and still spends, and the summary must
   * say so. `null` ⇒ fall back to the visible rows while the cells resolve.
   */
  totalBudgeted: number | null;
  totalSpent: number | null;
  /**
   * One line under the band saying what its figures are and are not — the
   * engine's own income and categorized spending — and how much of the
   * month's spending has no category and so is not in them.
   */
  bandNote?: ReactNode;
  /** Absent ⇒ rows have no trailing control at all. */
  envelopeActions?: EnvelopeActions;
  envelopes: LabEnvelope[];
  /** `YYYY-MM` */
  month: string;
  /** Already-localised, e.g. "Agosto de 2026". */
  monthLabel: string;
  onPreviousMonth?: () => void;
  onNextMonth?: () => void;
  /** Fills the month's plan from what was spent in the last three. */
  onUseAverage: () => void;
  /** Called when a row's budgeted amount is edited. Absent ⇒ read-only. */
  onBudgetedChange?: (envelopeId: string, amount: number) => void;
  isEnvelopesLoading: boolean;
  /** Bottom-right note: the byline. */
  footnote?: ReactNode;
};

export function BudgetView({ data }: { data: BudgetViewData }) {
  // What the visible list adds up to. The rows' shares stay relative to this,
  // because a row's percentage is its slice of the list it sits in.
  const visibleBudgeted = data.envelopes.reduce(
    (sum, envelope) => sum + envelope.budgeted,
    0,
  );
  const visibleSpent = data.envelopes.reduce(
    (sum, envelope) => sum + envelope.spent,
    0,
  );

  // The band is a statement about the whole month, hidden categories included.
  const bandBudgeted = data.totalBudgeted ?? visibleBudgeted;
  const bandSpent = data.totalSpent ?? visibleSpent;

  return (
    <View
      style={{
        flex: 1,
        overflowY: 'auto',
        backgroundColor: 'var(--dfl-canvas)',
        color: 'var(--dfl-text)',
      }}
    >
      <View
        style={{
          width: '100%',
          maxWidth: 1560,
          alignSelf: 'center',
          flexShrink: 0,
          padding: '22px 40px 40px',
          gap: 20,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 20,
          }}
        >
          <View style={{ gap: 5, paddingLeft: 2 }}>
            <h1
              style={{
                margin: 0,
                fontSize: 30,
                fontWeight: 700,
                letterSpacing: -0.8,
                color: 'var(--dfl-text)',
              }}
            >
              <Trans>Orçamento</Trans>
            </h1>
            <Text style={{ fontSize: 13.5, color: 'var(--dfl-text-2)' }}>
              <Trans>Seu plano para este mês</Trans>
            </Text>
          </View>

          <MonthChip
            label={data.monthLabel}
            onPrevious={data.onPreviousMonth}
            onNext={data.onNextMonth}
          />
        </View>

        {/* Without a plan the band has nothing to say but zeros. */}
        {data.totalBudgeted === 0 ? (
          <PlanNudge month={data.month} onUseAverage={data.onUseAverage} />
        ) : (
          <BudgetBand
            income={data.income ?? 0}
            budgeted={bandBudgeted}
            spent={bandSpent}
            toDistribute={data.toDistribute}
          />
        )}

        {data.totalBudgeted !== 0 && data.bandNote && (
          <Text
            style={{
              fontSize: 12,
              lineHeight: 1.45,
              paddingLeft: 2,
              color: 'var(--dfl-text-3)',
            }}
          >
            {data.bandNote}
          </Text>
        )}

        <LabSection label={<Trans>Por categoria</Trans>}>
          {data.envelopes.length === 0 ? (
            <EmptyPanel>
              {data.isEnvelopesLoading ? (
                <Trans>Carregando categorias…</Trans>
              ) : (
                <Trans>Nenhuma categoria de despesa neste mês.</Trans>
              )}
            </EmptyPanel>
          ) : (
            <BudgetEnvelopes
              envelopes={data.envelopes}
              totalBudgeted={visibleBudgeted}
              onBudgetedChange={data.onBudgetedChange}
              envelopeActions={data.envelopeActions}
            />
          )}
        </LabSection>

        {data.footnote && (
          <Text
            style={{
              fontSize: 11,
              letterSpacing: 0.6,
              // The quietest tier, at full strength: dimmed further it fell
              // under the contrast small type needs.
              color: 'var(--dfl-text-3)',
              textAlign: 'right',
            }}
          >
            {data.footnote}
          </Text>
        )}
      </View>
    </View>
  );
}

/** What a panel shows when it has nothing to show. */
function EmptyPanel({ children }: { children: ReactNode }) {
  return (
    <View
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 88,
        padding: '22px 24px',
        backgroundColor: 'var(--dfl-surface)',
        border: '1px solid var(--dfl-line)',
        borderRadius: 'var(--dfl-radius)',
        boxShadow: 'var(--dfl-shadow)',
      }}
    >
      <Text style={{ fontSize: 13, color: 'var(--dfl-text-3)' }}>
        {children}
      </Text>
    </View>
  );
}
