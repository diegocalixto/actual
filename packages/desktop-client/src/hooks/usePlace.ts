import { useLocation } from 'react-router';

import { placeOfPage } from '#components/appshell/navigation';
import type { PlaceId } from '#components/kit/places';
import { useAutopilot } from '#insights/useInsights';

/** The place the page on screen belongs to; `null` on Início. */
export function usePlace(): PlaceId | null {
  const { pathname } = useLocation();
  const { status } = useAutopilot();
  return placeOfPage(pathname, status?.cardIds);
}
