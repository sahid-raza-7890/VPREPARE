export interface BehavioralData {
  scrollPercentage: number;
  activeTime: number;
  totalTime: number;
  tabSwitches: number;
  checkpointsCompleted: number;
  isWindowActive: boolean;
  lastActivityTime: number;
}

export class BehavioralTracker {
  private data: BehavioralData;
  private startTime: number;
  private lastScrollPosition: number = 0;
  private maxScrollPercentage: number = 0;
  private intervalId: NodeJS.Timeout | null = null;
  private observers: IntersectionObserver[] = [];
  private listeners: Map<string, EventListener> = new Map();

  constructor() {
    this.data = {
      scrollPercentage: 0,
      activeTime: 0,
      totalTime: 0,
      tabSwitches: 0,
      checkpointsCompleted: 0,
      isWindowActive: true,
      lastActivityTime: Date.now(),
    };
    this.startTime = Date.now();
  }

  start(): void {
    this.setupScrollTracking();
    this.setupVisibilityTracking();
    this.setupActivityTimer();
  }

  stop(): void {
    this.cleanup();
  }

  private setupScrollTracking(): void {
    const handleScroll = () => {
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight - windowHeight;
      const scrolled = window.scrollY;
      const percentage = Math.round((scrolled / documentHeight) * 100);

      this.maxScrollPercentage = Math.max(this.maxScrollPercentage, percentage);
      this.data.scrollPercentage = this.maxScrollPercentage;
      this.data.lastActivityTime = Date.now();
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    this.listeners.set('scroll', handleScroll);
  }

  private setupVisibilityTracking(): void {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        this.data.isWindowActive = false;
        this.data.tabSwitches++;
      } else {
        this.data.isWindowActive = true;
        this.data.lastActivityTime = Date.now();
      }
    };

    const handleBlur = () => {
      this.data.isWindowActive = false;
    };

    const handleFocus = () => {
      this.data.isWindowActive = true;
      this.data.lastActivityTime = Date.now();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);

    this.listeners.set('visibilitychange', handleVisibilityChange);
    this.listeners.set('blur', handleBlur);
    this.listeners.set('focus', handleFocus);
  }

  private setupActivityTimer(): void {
    this.intervalId = setInterval(() => {
      const now = Date.now();
      this.data.totalTime = Math.floor((now - this.startTime) / 1000);

      if (this.data.isWindowActive && now - this.data.lastActivityTime < 30000) {
        this.data.activeTime++;
      }
    }, 1000);
  }

  setupCheckpoints(checkpointElements: HTMLElement[]): void {
    checkpointElements.forEach((element, index) => {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting && !element.dataset.completed) {
              element.dataset.completed = 'true';
              this.data.checkpointsCompleted++;
              this.data.lastActivityTime = Date.now();
            }
          });
        },
        { threshold: 0.5 }
      );

      observer.observe(element);
      this.observers.push(observer);
    });
  }

  getData(): BehavioralData {
    return { ...this.data };
  }

  hasMetMinimumRequirements(minTime: number = 900, minScroll: number = 90): boolean {
    return this.data.totalTime >= minTime && this.data.scrollPercentage >= minScroll;
  }

  getEngagementRatio(): number {
    if (this.data.totalTime === 0) return 0;
    return this.data.activeTime / this.data.totalTime;
  }

  private cleanup(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    this.observers.forEach((observer) => observer.disconnect());
    this.observers = [];

    this.listeners.forEach((listener, event) => {
      if (event === 'scroll') {
        window.removeEventListener('scroll', listener as EventListener);
      } else if (event === 'blur' || event === 'focus') {
        window.removeEventListener(event, listener as EventListener);
      } else {
        document.removeEventListener(event, listener as EventListener);
      }
    });
    this.listeners.clear();
  }
}
