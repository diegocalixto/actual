import { useCallback } from 'react';
import {
  useLocation,
  // oxlint-disable-next-line eslint/no-restricted-imports
  useNavigate as useNavigateReactRouter,
} from 'react-router';
import type {
  Location,
  NavigateFunction,
  NavigateOptions,
  To,
} from 'react-router';

export function useNavigate(): NavigateFunction {
  const location = useLocation();
  const navigate = useNavigateReactRouter();
  return useCallback(
    (to: To | number, options: NavigateOptions = {}) => {
      if (typeof to === 'number') {
        void navigate(to);
      } else {
        const { previousLocation, ...previousOriginalState } =
          location.state || {};

        const isReplacing = options.replace ?? isSamePath(to, location);
        const optionsWithPrevLocation: NavigateOptions = {
          ...options,
          replace: isReplacing || undefined,
          state: {
            ...options?.state,
            // What the new page has behind it in the history: this one, or
            // what this one has, when the new page takes its place.
            previousLocation: isReplacing ? previousLocation : location,
          },
        };

        if (
          previousLocation == null ||
          !isSamePath(to, previousLocation) ||
          JSON.stringify(options?.state || {}) !==
            JSON.stringify(previousOriginalState)
        ) {
          void navigate(to, optionsWithPrevLocation);
        } else {
          // `to` is the same as the previous location. Just go back.
          void navigate(-1);
        }
      }
    },
    [navigate, location],
  );
}

function isSamePath(to: To, location: Location) {
  return to === location.pathname + location.search + location.hash;
}
