/**
 * What the bank tells about a card beyond its entries: the bill's dates, what
 * it came to and the credit left. Kept as a note, like everything the
 * autopilot writes down, so it reaches every device with the file.
 */

export type CardBill = {
  id: string;
  /** `YYYY-MM-DD` */
  dueDate: string;
  /** Integer minor units, positive for money owed. */
  total: number;
  minimumPayment: number | null;
};

export type CardDetails = {
  /** Day the open bill closes, as last informed. */
  closeDate: string | null;
  /** Day the current bill falls due, as last informed. */
  dueDate: string | null;
  limit: number | null;
  available: number | null;
  minimumPayment: number | null;
  /** Closed bills, newest first. */
  bills: CardBill[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const day = (value: unknown) =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
const amount = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

export function readCardDetails(
  note: string | null | undefined,
): CardDetails | null {
  if (!note) {
    return null;
  }
  let value: unknown;
  try {
    value = JSON.parse(note);
  } catch {
    return null;
  }
  if (!isRecord(value)) {
    return null;
  }
  const bills = Array.isArray(value.bills) ? value.bills : [];
  return {
    closeDate: day(value.closeDate),
    dueDate: day(value.dueDate),
    limit: amount(value.limit),
    available: amount(value.available),
    minimumPayment: amount(value.minimumPayment),
    bills: bills.flatMap(bill => {
      if (!isRecord(bill) || typeof bill.id !== 'string') {
        return [];
      }
      const dueDate = day(bill.dueDate);
      const total = amount(bill.total);
      return dueDate === null || total === null
        ? []
        : [
            {
              id: bill.id,
              dueDate,
              total,
              minimumPayment: amount(bill.minimumPayment),
            },
          ];
    }),
  };
}
