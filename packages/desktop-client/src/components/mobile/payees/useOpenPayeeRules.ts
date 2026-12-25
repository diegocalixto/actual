import { send } from '@actual-app/core/platform/client/connection';
import type { PayeeEntity } from '@actual-app/core/types/models';

import { useNavigate } from '#hooks/useNavigate';
import { usePayeeRuleCounts } from '#hooks/usePayeeRuleCounts';

/** Opens the rules a payee is in, or the first one it would have. */
export function useOpenPayeeRules() {
  const navigate = useNavigate();
  const { data: ruleCounts } = usePayeeRuleCounts();

  return async (payee: PayeeEntity) => {
    if (!ruleCounts?.get(payee.id)) {
      void navigate('/rules/new', {
        state: {
          rule: {
            conditions: [
              { field: 'payee', op: 'is', value: payee.id, type: 'id' },
            ],
          },
        },
      });
      return;
    }

    try {
      const rules = await send('payees-get-rules', { id: payee.id });
      const ids = rules.map(rule => rule.id).join(',');
      void navigate(`/rules?visible-rules=${ids}`);
    } catch (error) {
      console.error('Failed to fetch payee rules:', error);
      void navigate('/rules');
    }
  };
}
