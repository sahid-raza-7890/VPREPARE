import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * useCamera — Securely manages camera streams for proctoring
 */
export function useCamera() {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setStream(null);
    }
  }, []);

  const startCamera = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user',
        },
        audio: false,
      });
      
      streamRef.current = mediaStream;
      setStream(mediaStream);
    } catch (err) {
      console.error('[useCamera] Error:', err);
      if (err instanceof Error) {
        if (err.name === 'NotAllowedError') setError('Camera access denied. Please enable it in browser settings.');
        else if (err.name === 'NotFoundError') setError('No camera found on this device.');
        else setError('Failed to access camera.');
      } else {
        setError('An unknown error occurred while accessing camera.');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Ensure cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  return {
    stream,
    error,
    isLoading,
    startCamera,
    stopCamera,
  };
}
