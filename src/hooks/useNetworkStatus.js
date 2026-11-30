import { useState, useEffect } from 'react';
import { networkStatusService } from '../services/networkStatusService';

/**
 * React hook for consuming network and server reachability status
 */
export function useNetworkStatus() {
  const [status, setStatus] = useState(() => networkStatusService.getState());

  useEffect(() => {
    const unsubscribe = networkStatusService.subscribe((newStatus) => {
      setStatus(newStatus);
    });

    return unsubscribe;
  }, []);

  const checkConnectivity = () => {
    return networkStatusService.verifyServerConnectivity();
  };

  return {
    ...status,
    checkConnectivity,
  };
}

export default useNetworkStatus;
