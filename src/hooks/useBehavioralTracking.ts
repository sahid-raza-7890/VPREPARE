import { useEffect, useRef, useState } from 'react';
import { BehavioralTracker } from '../lib/behavioral-tracker';

export function useBehavioralTracking() {
  const trackerRef = useRef<BehavioralTracker | null>(null);
  const [trackingData, setTrackingData] = useState({
    scrollPercentage: 0,
    activeTime: 0,
    totalTime: 0,
    tabSwitches: 0,
    checkpointsCompleted: 0,
    isWindowActive: true,
  });

  useEffect(() => {
    trackerRef.current = new BehavioralTracker();
    trackerRef.current.start();

    const interval = setInterval(() => {
      if (trackerRef.current) {
        setTrackingData(trackerRef.current.getData());
      }
    }, 1000);

    return () => {
      clearInterval(interval);
      if (trackerRef.current) {
        trackerRef.current.stop();
      }
    };
  }, []);

  const setupCheckpoints = (elements: HTMLElement[]) => {
    if (trackerRef.current) {
      trackerRef.current.setupCheckpoints(elements);
    }
  };

  const hasMetMinimumRequirements = (minTime = 900, minScroll = 90) => {
    if (!trackerRef.current) return false;
    return trackerRef.current.hasMetMinimumRequirements(minTime, minScroll);
  };

  const getEngagementRatio = () => {
    if (!trackerRef.current) return 0;
    return trackerRef.current.getEngagementRatio();
  };

  return {
    trackingData,
    setupCheckpoints,
    hasMetMinimumRequirements,
    getEngagementRatio,
  };
}
