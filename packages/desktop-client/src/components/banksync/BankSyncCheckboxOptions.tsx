import React from 'react';
import { Trans } from 'react-i18next';

import { SwitchLine } from '#components/kit/FormLine';
import { FIELD_LOOK } from '#components/kit/looks';

import type { useBankSyncAccountSettings } from './useBankSyncAccountSettings';

/** What is brought from the bank, and what is made of it. */
export function BankSyncCheckboxOptions({
  settings: {
    importPending,
    setImportPending,
    importNotes,
    setImportNotes,
    reimportDeleted,
    setReimportDeleted,
    importTransactions,
    setImportTransactions,
    updateDates,
    setUpdateDates,
  },
}: {
  settings: ReturnType<typeof useBankSyncAccountSettings>;
}) {
  return (
    <>
      <SwitchLine
        look={FIELD_LOOK.entries}
        id="form_pending"
        isOn={importPending}
        isDisabled={!importTransactions}
        onToggle={setImportPending}
      >
        <Trans>Trazer as compras pendentes</Trans>
      </SwitchLine>
      <SwitchLine
        look={FIELD_LOOK.note}
        id="form_notes"
        isOn={importNotes}
        isDisabled={!importTransactions}
        onToggle={setImportNotes}
      >
        <Trans>Guardar a descrição do banco</Trans>
      </SwitchLine>
      <SwitchLine
        look={FIELD_LOOK.repeat}
        id="form_reimport_deleted"
        isOn={reimportDeleted}
        isDisabled={!importTransactions}
        onToggle={setReimportDeleted}
      >
        <Trans>Trazer de volta o que eu excluir</Trans>
      </SwitchLine>
      <SwitchLine
        look={FIELD_LOOK.date}
        id="form_update_dates"
        isOn={updateDates}
        isDisabled={!importTransactions}
        onToggle={setUpdateDates}
      >
        <Trans>Corrigir as datas pelas do banco</Trans>
      </SwitchLine>
      <SwitchLine
        look={FIELD_LOOK.bank}
        id="form_import_transactions"
        isOn={!importTransactions}
        note={<Trans>Para investimentos: sem os lançamentos</Trans>}
        onToggle={isOn => setImportTransactions(!isOn)}
      >
        <Trans>Trazer só o saldo</Trans>
      </SwitchLine>
    </>
  );
}
