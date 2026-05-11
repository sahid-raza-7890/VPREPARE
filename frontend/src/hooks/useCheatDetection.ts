import { useEffect, useRef } from 'react';

export function useCheatDetection(
  stream: MediaStream | null,
  onCheatDetected: (reason: string) => void,
  active: boolean = true
) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const previousImageData = useRef<Uint8ClampedArray | null>(null);
  const lastCheatTime = useRef<number>(0);

  useEffect(() => {
    if (!stream || !active) return;

    // Set up hidden video and canvas for processing
    const video = document.createElement('video');
    video.srcObject = stream;
    video.autoplay = true;
    video.muted = true;
    video.playsInline = true;
    videoRef.current = video;

    const canvas = document.createElement('canvas');
    canvas.width = 64; // Low res for performance
    canvas.height = 48;
    canvasRef.current = canvas;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    let animationFrameId: number;
    let lastProcessTime = 0;

    const processFrame = (timestamp: number) => {
      animationFrameId = requestAnimationFrame(processFrame);

      // Process at ~5 frames per second to save CPU
      if (timestamp - lastProcessTime < 200) return;
      lastProcessTime = timestamp;

      if (!video || video.videoWidth === 0) return;

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;

      let totalBrightness = 0;
      
      // Calculate brightness
      for (let i = 0; i < data.length; i += 4) {
        // R, G, B
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        totalBrightness += (r + g + b) / 3;
      }
      
      const avgBrightness = totalBrightness / (canvas.width * canvas.height);

      // 1. Detect Camera Cover / Extreme Low Light
      if (avgBrightness < 15) {
        triggerCheat('Camera covered or extremely low light detected!');
        return;
      }

      // 2. Detect Massive Motion (Someone jumping in/out of frame)
      if (previousImageData.current) {
        let diffCount = 0;
        const prevData = previousImageData.current;
        for (let i = 0; i < data.length; i += 4) {
          const rDiff = Math.abs(data[i] - prevData[i]);
          const gDiff = Math.abs(data[i + 1] - prevData[i + 1]);
          const bDiff = Math.abs(data[i + 2] - prevData[i + 2]);
          
          if (rDiff + gDiff + bDiff > 100) {
            diffCount++;
          }
        }
        
        const diffRatio = diffCount / (canvas.width * canvas.height);
        
        // If more than 60% of the screen changed drastically in 200ms, flag it.
        if (diffRatio > 0.6) {
          triggerCheat('Suspicious sudden movement or leaving frame detected!');
        }
      }

      previousImageData.current = new Uint8ClampedArray(data);
    };

    const triggerCheat = (reason: string) => {
      const now = Date.now();
      // Throttle warnings to max 1 every 5 seconds
      if (now - lastCheatTime.current > 5000) {
        lastCheatTime.current = now;
        onCheatDetected(reason);
      }
    };

    video.play().then(() => {
      animationFrameId = requestAnimationFrame(processFrame);
    }).catch(e => console.error('CV Video play error:', e));

    return () => {
      cancelAnimationFrame(animationFrameId);
      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.srcObject = null;
      }
    };
  }, [stream, active, onCheatDetected]);
}
