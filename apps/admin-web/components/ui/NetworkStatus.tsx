import React, { useEffect, useState } from 'react';

type NetworkStatus = 'online' | 'offline' | 'slow';

export const useNetworkStatus = () => {
  const [status, setStatus] = useState<NetworkStatus>('online');

  useEffect(() => {
    const updateStatus = () => {
      if (!navigator.onLine) {
        setStatus('offline');
        return;
      }

      // Simple network speed detection
      const connection = (navigator as any).connection;
      if (connection) {
        const effectiveType = connection.effectiveType;
        if (effectiveType === 'slow-2g' || effectiveType === '2g') {
          setStatus('slow');
        } else {
          setStatus('online');
        }
      } else {
        setStatus('online');
      }
    };

    updateStatus();

    window.addEventListener('online', updateStatus);
    window.addEventListener('offline', updateStatus);

    // Listen for connection changes if available
    const connection = (navigator as any).connection;
    if (connection) {
      connection.addEventListener('change', updateStatus);
    }

    return () => {
      window.removeEventListener('online', updateStatus);
      window.removeEventListener('offline', updateStatus);
      if (connection) {
        connection.removeEventListener('change', updateStatus);
      }
    };
  }, []);

  return status;
};

export const NetworkStatusIndicator: React.FC = () => {
  const status = useNetworkStatus();

  if (status === 'online') return null;

  return (
    <div className={`fixed top-0 left-0 right-0 z-40 px-4 py-2 text-center text-sm font-medium ${
      status === 'offline'
        ? 'bg-red-600 text-white'
        : 'bg-yellow-600 text-white'
    }`}>
      {status === 'offline' ? (
        <div className="flex items-center justify-center space-x-2">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M13.477 14.89A6 6 0 015.11 6.524l8.367 8.368zm1.414-1.414L6.524 5.11a6 6 0 018.367 8.367zM18 10a8 8 0 11-16 0 8 8 0 0116 0z" clipRule="evenodd" />
          </svg>
          <span>You are offline. Some features may not work.</span>
        </div>
      ) : (
        <div className="flex items-center justify-center space-x-2">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <span>Slow connection detected. App may be slower than usual.</span>
        </div>
      )}
    </div>
  );
};