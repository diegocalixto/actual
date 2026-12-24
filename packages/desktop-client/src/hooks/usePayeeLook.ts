import { LOOK, lookForMerchant } from '#components/kit/looks';
import type { Look } from '#components/kit/looks';
import { useCategories } from '#hooks/useCategories';
import { useLedger } from '#insights/useInsights';

const TRANSFER: Look = { glyph: 'transfer', color: '#5c6b82' };

/**
 * How each payee is drawn: by its name when that says what it is, else by the
 * category of the last thing bought from it — the drawing its lines have in
 * the register.
 */
export function usePayeeLook(): (payee: {
  id: string | null | undefined;
  name: string | null | undefined;
  transfer_acct?: string | null;
}) => Look {
  const { entries } = useLedger();
  const { data: categories } = useCategories();
  const names = new Map(
    categories?.list.map(({ id, name }) => [id, name] as const),
  );
  const lastCategory = new Map<string, string>();
  for (const { payee, category } of entries) {
    if (payee && category && !lastCategory.has(payee)) {
      lastCategory.set(payee, category);
    }
  }

  return ({ id, name, transfer_acct: account }) => {
    if (account) {
      return TRANSFER;
    }
    const category = (id && lastCategory.get(id)) || null;
    return lookForMerchant(
      name ?? null,
      { id: category, name: (category && names.get(category)) || null },
      LOOK.store,
    );
  };
}
