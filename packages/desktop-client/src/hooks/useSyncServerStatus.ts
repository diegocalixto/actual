import { useServerURL } from '#components/ServerContext';
import { useSelector } from '#redux';

type SyncServerStatus = 'offline' | 'no-server' | 'online';

export function useSyncServerStatus(): SyncServerStatus {
  const serverUrl = useServerURL();
  const userData = useSelector(state => state.user.data);
  const isServerAway = useSelector(state => state.app.isServerAway);

  if (!serverUrl) {
    return 'no-server';
  }

  return isServerAway || !userData || userData.offline ? 'offline' : 'online';
}
