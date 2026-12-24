import type {
  RuleActionEntity,
  RuleConditionEntity,
  RuleEntity,
} from '@actual-app/core/types/models';
import { t } from 'i18next';

import { lookForMerchant } from '#components/kit/looks';
import type { Look } from '#components/kit/looks';
import { formatDay, formatMoney } from '#insights/format';

import { friendlyOp, groupActionsBySplitIndex, mapField } from './rule';

type Named = { id: string; name?: string | null };

/** What the ids in a rule stand for. */
type RuleNames = {
  payees: readonly Named[];
  categories: readonly Named[];
  accounts: readonly Named[];
  schedules: readonly Named[];
};

export type RuleReading = { look: Look; when: string; then: string };

/** Fields whose text says by itself what the rule is about: read first. */
const SUBJECTS = ['imported_payee', 'payee_name', 'payee', 'notes'];

const RULE_LOOK: Look = { glyph: 'sliders', color: '#7a6aa8' };
const SPLIT_LOOK: Look = { glyph: 'split', color: '#5c6b82' };
const SCHEDULE_LOOK: Look = { glyph: 'calendar', color: '#2e7bd1' };

const nameIn = (list: readonly Named[], id: unknown) =>
  list.find(item => item.id === id)?.name ?? t('(deleted)');

function readOne(field: unknown, value: unknown, names: RuleNames): string {
  if (value === null || value === undefined || value === '') {
    return t('nada');
  }
  switch (field) {
    case 'payee':
      return nameIn(names.payees, value);
    case 'category':
      return nameIn(names.categories, value);
    case 'account':
      return nameIn(names.accounts, value);
    case 'amount':
    case 'amount-inflow':
    case 'amount-outflow':
      return typeof value === 'number'
        ? formatMoney(Math.abs(value))
        : String(value);
    case 'date':
      return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
        ? `${formatDay(value)} ${value.slice(0, 4)}`
        : t('na data marcada');
    default:
      return String(value);
  }
}

const readMany = (field: unknown, value: unknown, names: RuleNames) =>
  Array.isArray(value)
    ? value.map(item => readOne(field, item, names)).join(', ')
    : readOne(field, value, names);

/** A pattern that is only a list of words reads as one: "IFOOD ou IFD". */
const readPattern = (pattern: string) =>
  /^[\p{L}\p{N}\s|]+$/u.test(pattern)
    ? pattern.split('|').join(t(' ou '))
    : pattern;

function readCondition(
  { field, op, value }: RuleConditionEntity,
  names: RuleNames,
): string {
  const text =
    op === 'matches'
      ? readPattern(String(value))
      : readMany(field, value, names);
  const what = field === 'notes' ? t('nota com {{text}}', { text }) : text;
  switch (op) {
    case 'is':
    case 'oneOf':
    case 'contains':
    case 'matches':
    case 'hasTags':
      return what;
    case 'isNot':
    case 'notOneOf':
    case 'doesNotContain':
      return t('menos {{what}}', { what });
    case 'isapprox':
      return t('cerca de {{what}}', { what });
    case 'gt':
    case 'gte':
      return field === 'date'
        ? t('depois de {{what}}', { what })
        : t('acima de {{what}}', { what });
    case 'lt':
    case 'lte':
      return field === 'date'
        ? t('antes de {{what}}', { what })
        : t('abaixo de {{what}}', { what });
    case 'isbetween': {
      const { num1, num2 } = value as { num1: number; num2: number };
      return t('de {{low}} a {{high}}', {
        low: formatMoney(Math.abs(num1)),
        high: formatMoney(Math.abs(num2)),
      });
    }
    default:
      // Budget or not, a tag among many: rare enough for the long form.
      return [mapField(field), friendlyOp(op), value === null ? '' : what]
        .filter(Boolean)
        .join(' ');
  }
}

function readAction(action: RuleActionEntity, names: RuleNames): string {
  switch (action.op) {
    case 'set': {
      const { field, value, options } = action;
      if (options?.formula || options?.template) {
        return t('{{field}} por fórmula', { field: mapField(field) });
      }
      if (field === 'cleared') {
        return value ? t('conferido') : t('não conferido');
      }
      if (value === null || value === '') {
        return t('sem {{field}}', { field: mapField(field) });
      }
      const text = readOne(field, value, names);
      return field === 'notes' ? t('nota: {{text}}', { text }) : text;
    }
    case 'prepend-notes':
    case 'append-notes':
      return t('nota: {{text}}', { text: action.value });
    case 'link-schedule':
      return nameIn(names.schedules, action.value);
    case 'delete-transaction':
      return t('apagar');
    default:
      return '';
  }
}

function lookOf(actions: readonly RuleActionEntity[], names: RuleNames): Look {
  const setTo = (field: string) => {
    const action = actions.find(
      item => item.op === 'set' && item.field === field && item.value,
    );
    return action ? String(action.value) : null;
  };
  const category = setTo('category');
  const payee = setTo('payee');
  const merchant = payee && nameIn(names.payees, payee);
  if (category) {
    return lookForMerchant(merchant, {
      id: category,
      name: nameIn(names.categories, category),
    });
  }
  if (merchant) {
    return lookForMerchant(merchant, { id: null, name: null }, RULE_LOOK);
  }
  return actions.some(({ op }) => op === 'link-schedule')
    ? SCHEDULE_LOOK
    : RULE_LOOK;
}

/**
 * A rule in the words of whoever wrote it: what it looks for and what becomes
 * of it. "Favorecido importado contém SPOTIFY, definir categoria para
 * Assinaturas" is "SPOTIFY" and "Assinaturas"; the long form is in the editor.
 */
export function readRule(rule: RuleEntity, names: RuleNames): RuleReading {
  // The first group is what applies to every part.
  const parts = groupActionsBySplitIndex(rule.actions).length - 1;
  const isAboutSubject = ({ field }: RuleConditionEntity) =>
    SUBJECTS.includes(field);
  const conditions = [
    ...rule.conditions.filter(isAboutSubject),
    ...rule.conditions.filter(condition => !isAboutSubject(condition)),
  ].map(condition => readCondition(condition, names));
  const actions = rule.actions.map(action => readAction(action, names));

  return {
    look: parts > 0 ? SPLIT_LOOK : lookOf(rule.actions, names),
    when:
      conditions.join(rule.conditionsOp === 'or' ? t(' ou ') : ' · ') ||
      t('Sempre'),
    then: [
      parts > 0 && t('dividir em {{number}}', { number: parts }),
      ...actions,
    ]
      .filter(Boolean)
      .join(' · '),
  };
}

/** A rule a schedule made for itself: it is changed where the schedule is. */
export const isScheduleRule = (rule: RuleEntity) =>
  rule.actions.some(({ op }) => op === 'link-schedule');
