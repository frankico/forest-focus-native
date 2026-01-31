
export enum TimerStatus {
    IDLE = 'IDLE',
    RUNNING = 'RUNNING',
    PAUSED = 'PAUSED',
    COMPLETED = 'COMPLETED',
    FAILED = 'FAILED'
}

export enum AppTab {
    FOCUS = 'FOCUS',
    TASKS = 'TASKS',
    STATS = 'STATS',
    SHOP = 'SHOP',
    ACHIEVEMENTS = 'ACHIEVEMENTS'
}

export interface Task {
    id: string;
    text: string;
    completed: boolean;
    createdAt: string; // Changed to string for easier serialization in RN
    duration: number;
    focused_minutes: number;
    completed_count: number;
}

export interface TreeRecord {
    id: string;
    treeType: string;
    startTime: string; // ISO string
    duration: number;
    status: 'COMPLETED' | 'FAILED';
    note?: string;
}

export interface FocusStats {
    totalMinutes: number;
    totalSessions: number;
    currentStreak: number;
    longestStreak: number;
    todayMinutes: number;
    weekMinutes: number;
    dailyFocus: { date: string; minutes: number }[];
    weeklyTrend: { day: string; minutes: number }[];
    treeDistribution: { type: string; count: number }[];
}

export interface UserProfile {
    id: string;
    name: string;
    level: number;
    currentExp: number;
    nextLevelExp: number;
    coins: number;
    avatar: string;
}

export interface FocusRewards {
    coins: number;
    exp: number;
}

export interface Achievement {
    id: string;
    name: string;
    description: string;
    icon: string;
    unlocked: boolean;
    condition: string;
}

export interface TreeType {
    id: string;
    name: string;
    emoji: string;
    stages: string[]; // Emoji for each stage
    cost: number;
    growthMinutes: number;
    growthSpeed: 'veryFast' | 'fast' | 'medium' | 'slow' | 'verySlow';
    description: string;
    owned: boolean;
    rarity: 'common' | 'uncommon' | 'rare' | 'legendary';
}

export interface TreeGrowthInfo {
    treeId: string;
    stage: number;
    stageIndex: number;
    emoji: string;
    progress: number;
    progressPercent: number;
    accumulatedMinutes: number;
    requiredMinutes: number;
    remainingMinutes: number;
    isFullyGrown: boolean;
    tree: TreeType;
}

export interface TreeStageBreakdown {
    stages: {
        stageIndex: number;
        emoji: string;
        startMinute: number;
        endMinute: number;
        isCurrent: boolean;
        isPassed: boolean;
    }[];
    currentMinute: number;
    totalRequired: number;
}
