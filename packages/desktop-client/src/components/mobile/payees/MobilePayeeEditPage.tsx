import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';

import { send } from '@actual-app/core/platform/client/connection';
import type { PayeeEntity } from '@actual-app/core/types/models';

import { PressLine } from '#components/kit/FormLine';
import { IconTile } from '#components/kit/IconTile';
import { FIELD_LOOK } from '#components/kit/looks';
import { FormPage } from '#components/mobile/FormPage';
import { InputField } from '#components/mobile/MobileForms';
import { useNavigate } from '#hooks/useNavigate';
import { usePayeeLook } from '#hooks/usePayeeLook';
import { usePayeeRuleCounts } from '#hooks/usePayeeRuleCounts';
import { usePayees } from '#hooks/usePayees';
import { useUndo } from '#hooks/useUndo';
import { addNotification } from '#notifications/notificationsSlice';
import { useDispatch } from '#redux';

import { useOpenPayeeRules } from './useOpenPayeeRules';

export function MobilePayeeEditPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const dispatch = useDispatch();
  const { showUndoNotification } = useUndo();
  const { data: payees = [] } = usePayees();
  const { data: ruleCounts = new Map<string, number>() } = usePayeeRuleCounts();
  const lookFor = usePayeeLook();
  const openPayeeRules = useOpenPayeeRules();
  const ruleCount = (id && ruleCounts.get(id)) || 0;

  const [payee, setPayee] = useState<PayeeEntity | null>(null);
  const [editedPayeeName, setEditedPayeeName] = useState('');

  // Load payee by ID
  useEffect(() => {
    if (id) {
      const foundPayee = payees.find(p => p.id === id);
      if (foundPayee) {
        setPayee(foundPayee);
        setEditedPayeeName(foundPayee.name);
      } else {
        // Payee not found, navigate back to payees list
        void navigate('/payees');
      }
    }
  }, [id, payees, navigate]);

  const handleSave = useCallback(async () => {
    if (!payee || !editedPayeeName.trim()) {
      return;
    }

    try {
      await send('payees-batch-change', {
        updated: [{ id: payee.id, name: editedPayeeName.trim() }],
      });
      showUndoNotification({
        message: t('Payee {{oldName}} renamed to {{newName}}', {
          oldName: payee.name,
          newName: editedPayeeName.trim(),
        }),
      });
      void navigate('/payees');
    } catch (error) {
      console.error('Failed to update payee:', error);
      dispatch(
        addNotification({
          notification: {
            type: 'error',
            message: t('Failed to update payee. Please try again.'),
          },
        }),
      );
    }
  }, [payee, editedPayeeName, dispatch, showUndoNotification, t, navigate]);

  return (
    <FormPage
      title={payee?.name ?? t('Payee')}
      onBack={() => void navigate(-1)}
      onSave={() => void handleSave()}
      isSaveDisabled={!payee || !editedPayeeName.trim()}
    >
      <InputField
        aria-label={t('Payee name')}
        tile={<IconTile look={lookFor({ id, name: editedPayeeName })} />}
        placeholder={t('Payee name')}
        value={editedPayeeName}
        onChangeValue={setEditedPayeeName}
      />
      {payee && (
        <PressLine
          look={FIELD_LOOK.rule}
          onPress={() => void openPayeeRules(payee)}
        >
          {ruleCount > 0
            ? t('{{count}} associated rules', { count: ruleCount })
            : t('Create rule')}
        </PressLine>
      )}
    </FormPage>
  );
}
