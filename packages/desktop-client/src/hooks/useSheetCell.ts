import { useEffect, useState } from 'react';

import { useSpreadsheet } from './useSpreadsheet';

/**
 * Reads a single numeric cell from an explicitly named sheet, outside any
 * `SheetNameProvider`: a provider would also capture the global bindings and
 * resolve them against the month's sheet.
 */
export function useSheetCell(
  sheetName: string,
  /** Pass `null` to skip the subscription, e.g. for a cell the active budget
   * type does not define. */
  cellName: string | null,
): number | null {
  const spreadsheet = useSpreadsheet();
  const [value, setValue] = useState<number | null>(null);

  useEffect(() => {
    setValue(null);

    if (cellName === null) {
      return;
    }

    return spreadsheet.bind(sheetName, cellName, result => {
      setValue(typeof result.value === 'number' ? result.value : null);
    });
  }, [spreadsheet, sheetName, cellName]);

  return value;
}
