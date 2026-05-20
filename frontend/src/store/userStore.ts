import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface RevisionItem {
  id: string | number;
  title: string;
  subject: string;
  phase: number;
  dueDate: string;
  status: 'overdue' | 'due' | 'upcoming';
  reward: number;
  // SM-2 fields
  easeFactor: number;
  interval: number;
  repetitions: number;
  nextReview: string; // ISO date string
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
  timestamp: string;
}

export interface UserProfile {
  // 1. Basic Info
  displayName: string;
  username: string;
  bio: string;
  avatarUrl: string;
  coverUrl: string;
  dob: string;
  gender: string;
  location: string;
  
  // 2. Educational & Professional
  educationLevel: string;
  fieldOfStudy: string;
  institution: string;
  professionalTitle: string;
  industry: string;
  portfolioUrl: string;
  linkedinUrl: string;
  websiteUrl: string;

  // 3. Learning Identity & Goals
  skillLevel: string;
  skillsHave: string[];
  skillsWant: string[];
  learningGoals: string[];

  // 4. Intermediate Onboarding
  educationBoard: string;
  intermediateStream: string;
  intermediateYear: 1 | 2;
}

export interface UserSettings {
  // 4. Account Options
  email: string;
  phone: string;
  twoFactorAuth: boolean;

  // 5. Connected Accounts
  connectedGoogle: boolean;
  connectedFacebook: boolean;
  connectedGithub: boolean;

  // 6. Privacy & Visibility
  publicProfile: boolean;
  showLeaderboard: boolean;
  searchVisibility: boolean;
  showLastSeen: boolean;

  // 7. Accessibility
  appLanguage: string;
  reduceMotion: boolean;
  highContrast: boolean;
  screenReaderOptimized: boolean;
  textSize: string;

  // 8. Notifications
  pushNotifications: boolean;
  emailNotifications: boolean;
  smsNotifications: boolean;

  // 9. Data & Ads
  dataSharing: boolean;
  personalizedAds: boolean;
}

interface UserState {
  // 📚 Course Execution Modes
  isReadingMode: boolean;
  activeLearningPath: string;

  // 📊 User Stats
  currentPoints: number;
  pointValueINR: number;
  streakDays: number;
  streakFreezes: number;
  globalRank: number;
  laiScores: { engagement: number; quiz: number; consistency: number; retention: number };
  weeklyData: Array<{ day: string; pts: number; label: string }>;
  questStates: { quiz: boolean; module: boolean };

  // 🎓 Learning Data
  completedUnits: (number | string)[];
  completedModules: (number | string)[];
  enrolledCourses: (number | string)[];
  revisionQueue: RevisionItem[];

  // 🎨 Theme & UI Settings
  accentColor: string;
  bgFlavor: string;
  animationsEnabled: boolean;

  // 👤 User Profile & App Settings
  profile: UserProfile;
  settings: UserSettings;

  // 🔔 Notifications
  notifications: NotificationItem[];

  // 🔐 Auth
  isAuthenticated: boolean;
  isAdmin: boolean;
  isAdminUnlocked: boolean;

  // 🛠️ Actions
  setIsReadingMode: (isReading: boolean) => void;
  setActiveLearningPath: (path: string) => void;
  
  addPoints: (amount: number) => void;
  deductPoints: (amount: number) => void;
  setCurrentPoints: (updater: number | ((prev: number) => number)) => void;
  
  setStreakFreezes: (freezes: number | ((prev: number) => number)) => void;
  setStreakDays: (days: number | ((prev: number) => number)) => void;
  setGlobalRank: (rank: number | ((prev: number) => number)) => void;
  
  updateLaiScores: (updater: (prev: any) => any) => void;
  updateQuestStates: (updater: (prev: any) => any) => void;
  updateWeeklyData: (updater: (prev: any[]) => any[]) => void;

  // 🎨 Theme Actions
  setAccentColor: (color: string) => void;
  setBgFlavor: (flavor: string) => void;
  setAnimationsEnabled: (enabled: boolean) => void;

  // 🔐 Auth Actions
  setIsAuthenticated: (auth: boolean) => void;
  setIsAdmin: (admin: boolean) => void;
  setIsAdminUnlocked: (unlocked: boolean) => void;

  // 🧠 Smart Active Review
  gradeRevisionCard: (id: string | number, quality: number) => void;

  // 🚀 The Magic Function
  markUnitComplete: (unitData: any, scorePct: number) => void;
  markModuleComplete: (moduleData: any, scorePct: number) => void;
  enrollInCourse: (courseId: number | string) => void;

  // 👤 Settings Actions
  updateProfile: (updates: Partial<UserProfile>) => void;
  updateSettings: (updates: Partial<UserSettings>) => void;
  setIntermediatePrefs: (board: string, stream: string, year: 1 | 2) => void;
  hydrateFromBackend: (extProfile: Record<string, any>, appSettings: Record<string, any>) => void;

  // 🔔 Notifications Actions
  addNotification: (notification: Omit<NotificationItem, 'id' | 'read' | 'timestamp'>) => void;
  markNotificationRead: (id: string) => void;
  clearNotifications: () => void;

  // 🔥 Streak
  updateStreak: (missed?: boolean) => void;
}

/**
 * Calculates the weighted Learning Authenticity Index (LAI)
 * Weights: Quiz (30%), Engagement (25%), Consistency (25%), Retention (20%)
 */
export const calculateOverallLai = (scores: { engagement: number; quiz: number; consistency: number; retention: number }): number => {
  const { quiz = 0, engagement = 0, consistency = 0, retention = 0 } = scores;
  
  // Weights decimal mapping
  const wQuiz = 0.30;
  const wEng = 0.25;
  const wCon = 0.25;
  const wRet = 0.20;

  const raw = (quiz * wQuiz) + (engagement * wEng) + (consistency * wCon) + (retention * wRet);
  
  // Handle 0 cases or NaN
  if (isNaN(raw)) return 0;
  
  return Math.min(100, Math.max(0, Math.round(raw)));
};

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      // 📚 Course Execution Modes
      isReadingMode: false,
      activeLearningPath: 'PHASE 1: Java Foundation',

      // 📊 User Stats
      currentPoints: 0,
      pointValueINR: 0.1, // 10 PTS = ₹1.00 INR
      streakDays: 0,
      streakFreezes: 0,
      globalRank: 0,
      laiScores: { engagement: 0, quiz: 0, consistency: 0, retention: 0 },
      weeklyData: [],
      questStates: { quiz: true, module: false },
      
      // 🎓 Learning Data
      completedUnits: [],
      completedModules: [],
      enrolledCourses: [],
      revisionQueue: [],

      // Theme & UI
      accentColor: 'purple',
      bgFlavor: 'oled',
      animationsEnabled: true,

      // Profile & Settings
      profile: {
        displayName: '',
        username: '',
        bio: '',
        avatarUrl: '',
        coverUrl: '',
        dob: '',
        gender: '',
        location: '',
        educationLevel: '',
        fieldOfStudy: '',
        institution: '',
        professionalTitle: '',
        industry: '',
        portfolioUrl: '',
        linkedinUrl: '',
        websiteUrl: '',
        skillLevel: 'Beginner',
        skillsHave: [],
        skillsWant: [],
        learningGoals: [],
        educationBoard: '',
        intermediateStream: '',
        intermediateYear: 1 as const,
      },
      settings: {
        email: '',
        phone: '',
        twoFactorAuth: false,
        connectedGoogle: false,
        connectedFacebook: false,
        connectedGithub: true,
        publicProfile: true,
        showLeaderboard: true,
        searchVisibility: true,
        showLastSeen: false,
        appLanguage: 'English',
        reduceMotion: false,
        highContrast: false,
        screenReaderOptimized: false,
        textSize: 'Medium',
        pushNotifications: true,
        emailNotifications: true,
        smsNotifications: false,
        dataSharing: true,
        personalizedAds: false
      },

      // Notifications
      notifications: [],

      // Auth
      isAuthenticated: false,
      isAdmin: false,
      isAdminUnlocked: false,

      // --- ACTIONS ---
      // Actions
      setIsReadingMode: (isReading) => set({ isReadingMode: isReading }),
      setActiveLearningPath: (path) => set({ activeLearningPath: path }),

      addPoints: (amount) => set((state) => ({ currentPoints: state.currentPoints + amount })),
      deductPoints: (amount) => set((state) => ({ currentPoints: Math.max(0, state.currentPoints - amount) })),
      setCurrentPoints: (updater) => set((state) => ({ currentPoints: typeof updater === 'function' ? updater(state.currentPoints) : updater })),
      
      
      setStreakFreezes: (freezes) => set((state) => ({ streakFreezes: typeof freezes === 'function' ? freezes(state.streakFreezes) : freezes })),
      setStreakDays: (days) => set((state) => ({ streakDays: typeof days === 'function' ? days(state.streakDays) : days })),
      setGlobalRank: (rank) => set((state) => ({ globalRank: typeof rank === 'function' ? rank(state.globalRank) : rank })),
      
      updateLaiScores: (updater) => set((state) => ({ laiScores: updater(state.laiScores) })),
      updateQuestStates: (updater) => set((state) => ({ questStates: updater(state.questStates) })),
      updateWeeklyData: (updater) => set((state) => ({ weeklyData: updater(state.weeklyData) })),

      // Theme Actions
      setAccentColor: (color) => set({ accentColor: color }),
      setBgFlavor: (flavor) => set({ bgFlavor: flavor }),
      setAnimationsEnabled: (enabled) => set({ animationsEnabled: enabled }),

      // Auth Actions
      setIsAuthenticated: (auth) => set({ isAuthenticated: auth }),
      setIsAdmin: (admin) => set({ isAdmin: admin }),
      setIsAdminUnlocked: (unlocked) => set({ isAdminUnlocked: unlocked }),

      // 👤 Profile & Settings Actions
      updateProfile: (updates) => set((state) => ({ profile: { ...state.profile, ...updates } })),
      updateSettings: (updates) => set((state) => ({ settings: { ...state.settings, ...updates } })),
      setIntermediatePrefs: (board, stream, year) => set((state) => ({
        profile: { ...state.profile, educationBoard: board, intermediateStream: stream, intermediateYear: year }
      })),
      hydrateFromBackend: (extProfile, appSettings) => set((state) => {
        // Merge backend extended_profile into local profile
        const mergedProfile = { ...state.profile };
        if (extProfile && typeof extProfile === 'object') {
          const ep = extProfile as Record<string, any>;
          if (ep.username) mergedProfile.username = ep.username;
          if (ep.bio) mergedProfile.bio = ep.bio;
          if (ep.dob) mergedProfile.dob = ep.dob;
          if (ep.gender) mergedProfile.gender = ep.gender;
          if (ep.location) mergedProfile.location = ep.location;
          if (ep.educationLevel) mergedProfile.educationLevel = ep.educationLevel;
          if (ep.fieldOfStudy) mergedProfile.fieldOfStudy = ep.fieldOfStudy;
          if (ep.institution) mergedProfile.institution = ep.institution;
          if (ep.professionalTitle) mergedProfile.professionalTitle = ep.professionalTitle;
          if (ep.industry) mergedProfile.industry = ep.industry;
          if (ep.portfolioUrl) mergedProfile.portfolioUrl = ep.portfolioUrl;
          if (ep.linkedinUrl) mergedProfile.linkedinUrl = ep.linkedinUrl;
          if (ep.websiteUrl) mergedProfile.websiteUrl = ep.websiteUrl;
          if (ep.skillLevel) mergedProfile.skillLevel = ep.skillLevel;
          if (Array.isArray(ep.skillsHave)) mergedProfile.skillsHave = ep.skillsHave;
          if (Array.isArray(ep.skillsWant)) mergedProfile.skillsWant = ep.skillsWant;
          if (Array.isArray(ep.learningGoals)) mergedProfile.learningGoals = ep.learningGoals;
        }

        // Merge backend app_settings into local settings
        const mergedSettings = { ...state.settings };
        if (appSettings && typeof appSettings === 'object') {
          const as2 = appSettings as Record<string, any>;
          for (const key of Object.keys(as2)) {
            if (key in mergedSettings) {
              (mergedSettings as any)[key] = as2[key];
            }
          }
        }

        // Also hydrate accentColor if stored
        const newAccent = (appSettings as any)?.accentColor;

        return {
          profile: mergedProfile,
          settings: mergedSettings,
          ...(newAccent ? { accentColor: newAccent } : {}),
        };
      }),

      // 🔔 Notifications Actions
      addNotification: (notification) => set((state) => {
        const newNotif = {
          ...notification,
          id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          read: false,
          timestamp: new Date().toISOString()
        };
        return { notifications: [newNotif, ...state.notifications].slice(0, 50) };
      }),
      markNotificationRead: (id) => set((state) => ({
        notifications: state.notifications.map(n => n.id === id ? { ...n, read: true } : n)
      })),
      clearNotifications: () => set((state) => ({
        notifications: state.notifications.map(n => ({ ...n, read: true }))
      })),

      // 🔥 Streak Actions
      updateStreak: (missed = false) => set((state) => {
        if (missed) {
          const newNotif = {
            id: `notif-${Date.now()}`,
            title: 'Streak Broken',
            message: state.streakFreezes > 0 ? 'You used a Streak Freeze! Practice today to keep your streak.' : 'Oh no! You broke your streak.',
            type: 'warning' as const,
            read: false,
            timestamp: new Date().toISOString()
          };
          if (state.streakFreezes > 0) {
            return { streakFreezes: state.streakFreezes - 1, notifications: [newNotif, ...state.notifications].slice(0, 50) };
          }
          return { streakDays: 0, notifications: [newNotif, ...state.notifications].slice(0, 50) };
        }
        
        const newNotif = {
          id: `notif-${Date.now()}`,
          title: '🔥 Streak Extended!',
          message: `You're on a ${state.streakDays + 1} day streak! Keep it up!`,
          type: 'success' as const,
          read: false,
          timestamp: new Date().toISOString()
        };
        return { streakDays: state.streakDays + 1, notifications: [newNotif, ...state.notifications].slice(0, 50) };
      }),

      // 🧠 Smart Active Review Grading
      gradeRevisionCard: (id, quality) => set((state) => {
        const now = new Date();
        return {
          revisionQueue: state.revisionQueue.map(item => {
            if (item.id !== id) return item;

            let { easeFactor, interval, repetitions } = item;

            // SM-2 Algorithm
            if (quality < 3) {
              // Failed — reset
              repetitions = 0;
              interval = 1;
            } else {
              // Passed
              repetitions += 1;
              if (repetitions === 1) interval = 1;
              else if (repetitions === 2) interval = 3;
              else interval = Math.round(interval * easeFactor);
            }

            // Update ease factor (minimum 1.3)
            easeFactor = Math.max(1.3, easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));

            const nextDate = new Date(now);
            nextDate.setDate(nextDate.getDate() + interval);

            const phase = repetitions === 0 ? 1 : repetitions <= 2 ? repetitions + 1 : Math.min(7, repetitions);

            return {
              ...item,
              easeFactor,
              interval,
              repetitions,
              phase,
              nextReview: nextDate.toISOString(),
              dueDate: interval === 1 ? 'Tomorrow' : `In ${interval} days`,
              status: 'upcoming' as const,
              reward: Math.round(item.reward * (quality >= 4 ? 1.5 : 1)),
            };
          })
        };
      }),

      // 🚀 The Magic Function
      markUnitComplete: (unitData, scorePct) => set((state) => {
        if (state.completedUnits.includes(unitData.id)) return state;

        const reward = unitData.reward || 75;

        const newRevisionItem: RevisionItem = {
          id: `rev-${Date.now()}`,
          title: unitData.title,
          subject: unitData.subject || 'General',
          phase: 1,
          dueDate: 'Tomorrow',
          status: 'upcoming',
          reward: reward * 2,
          easeFactor: 2.5,
          interval: 1,
          repetitions: 0,
          nextReview: new Date(Date.now() + 86400000).toISOString(),
        };

        const newNotif = {
          id: `notif-${Date.now()}-badge`,
          title: 'Unit Master!',
          message: `You completed ${unitData.title} and earned ${reward} PTS!`,
          type: 'success' as const,
          read: false,
          timestamp: new Date().toISOString()
        };

        return {
          completedUnits: [...state.completedUnits, unitData.id],
          currentPoints: state.currentPoints + reward,
          streakDays: state.streakDays + 1,
          globalRank: Math.max(1, state.globalRank - 2),
          revisionQueue: [...state.revisionQueue, newRevisionItem],
          questStates: { ...state.questStates, quiz: true },
          notifications: [newNotif, ...state.notifications].slice(0, 50),
          laiScores: {
            ...state.laiScores,
            engagement: Math.min(100, Math.round((state.laiScores.engagement * 0.8 + 100 * 0.2))),
            quiz: Math.min(100, Math.round((state.laiScores.quiz * 0.7 + scorePct * 0.3))),
            consistency: Math.min(100, state.laiScores.consistency + 2),
            retention: Math.min(100, state.laiScores.retention + 1),
          }
        };
      }),

      enrollInCourse: (courseId) => set((state) => {
        if (!state.enrolledCourses?.includes(courseId)) {
          return { enrolledCourses: [...(state.enrolledCourses || []), courseId] };
        }
        return state;
      }),

      markModuleComplete: (moduleData, scorePct) => set((state) => {
        if (state.completedModules.includes(moduleData.id)) return state;

        const reward = moduleData.reward || 100;

        const newNotif = {
          id: `notif-${Date.now()}-module`,
          title: 'Module Mastered!',
          message: `You completed ${moduleData.title} and earned ${reward} PTS!`,
          type: 'success' as const,
          read: false,
          timestamp: new Date().toISOString()
        };

        return {
          completedModules: [...state.completedModules, moduleData.id],
          currentPoints: state.currentPoints + reward,
          notifications: [newNotif, ...state.notifications].slice(0, 50),
          laiScores: {
            ...state.laiScores,
            quiz: Math.min(100, Math.round((state.laiScores.quiz * 0.7 + scorePct * 0.3))),
          }
        };
      })
    }),
    {
      name: 'vprepare-user-store',
      version: 1,
      partialize: (state) => ({
        currentPoints: state.currentPoints,
        streakDays: state.streakDays,
        streakFreezes: state.streakFreezes,
        globalRank: state.globalRank,
        laiScores: state.laiScores,
        weeklyData: state.weeklyData,
        questStates: state.questStates,
        completedUnits: state.completedUnits,
        completedModules: state.completedModules,
        enrolledCourses: state.enrolledCourses,
        revisionQueue: state.revisionQueue,
        accentColor: state.accentColor,
        bgFlavor: state.bgFlavor,
        animationsEnabled: state.animationsEnabled,
        profile: state.profile,
        settings: state.settings,
        notifications: state.notifications,
        isAuthenticated: state.isAuthenticated,
        isAdmin: state.isAdmin,
      }),
    }
  )
);