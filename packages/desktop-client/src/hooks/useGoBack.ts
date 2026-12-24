import { useNavigate } from './useNavigate';

/**
 * The way back of a page: where one came from, or its parent when it is the
 * first page opened — a link, a reload, an installed app starting where it
 * stopped — and there is nothing to go back to.
 */
export function useGoBack(parent: string): () => void {
  const navigate = useNavigate();
  return () => {
    // The router numbers the entries it adds; the first one is 0.
    const hasHistory = Number(window.history.state?.idx) > 0;
    if (hasHistory) {
      void navigate(-1);
    } else {
      void navigate(parent, { replace: true });
    }
  };
}
