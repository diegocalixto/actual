import { useEffect } from 'react';

import * as Platform from '@actual-app/core/shared/platform';

import { useNavigate } from '#hooks/useNavigate';

export function GlobalKeys() {
  const navigate = useNavigate();
  useEffect(() => {
    const handleKeys = (e: KeyboardEvent) => {
      if (Platform.isBrowser) {
        return;
      }

      if (e.metaKey) {
        switch (e.key) {
          case '1':
            void navigate('/home');
            break;
          case '2':
            void navigate('/spending');
            break;
          case '3':
            void navigate('/accounts');
            break;
          case '4':
            void navigate('/subscriptions');
            break;
          case ',':
            if (Platform.OS === 'mac') {
              void navigate('/settings');
            }
            break;
          default:
        }
      }
    };

    document.addEventListener('keydown', handleKeys);

    return () => document.removeEventListener('keydown', handleKeys);
  }, [navigate]);

  return null;
}
