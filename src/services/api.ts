
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserProfile, FocusStats, Task, TreeRecord, TreeType, FocusRewards, Achievement, TreeGrowthInfo, TreeStageBreakdown } from '../types';

// Mock initial data
const INITIAL_USER: UserProfile = {
    id: 'user_1',
    name: '专注者',
    level: 1,
    currentExp: 0,
    nextLevelExp: 100,
    coins: 0,
    avatar: '🌱'
};

const INITIAL_STATS: FocusStats = {
    totalMinutes: 0,
    totalSessions: 0,
    currentStreak: 0,
    longestStreak: 0,
    todayMinutes: 0,
    weekMinutes: 0,
    dailyFocus: [],
    weeklyTrend: [],
    treeDistribution: []
};

// Storage Keys
const KEYS = {
    USER: 'forest_focus_user',
    STATS: 'forest_focus_stats',
    TASKS: 'forest_focus_tasks',
    FOCUS_RECORDS: 'forest_focus_records',
    TREE_TYPES: 'forest_focus_tree_types',
    ACHIEVEMENTS: 'forest_focus_achievements',
    FOREST_MAP: 'forest_focus_map'
};

// Default Trees
export const DEFAULT_TREE_TYPES: TreeType[] = [
    {
        id: 'default',
        name: '小树苗',
        emoji: '🌳',
        stages: ['🌱', '🌿', '🪴', '🌳'],
        cost: 0,
        growthMinutes: 180, // 3h
        growthSpeed: 'fast',
        description: '默认树木，伴你开始专注之旅',
        owned: true,
        rarity: 'common'
    },
    {
        id: 'bonsai',
        name: '盆栽',
        emoji: '🪴',
        stages: ['🌱', '🌿', '🪴', '🪴'],
        cost: 150,
        growthMinutes: 90, // 1.5h
        growthSpeed: 'veryFast',
        description: '小巧精致的盆栽，生长迅速',
        owned: false,
        rarity: 'common'
    },
    {
        id: 'cactus',
        name: '仙人掌',
        emoji: '🌵',
        stages: ['🌱', '🌵', '🌵', '🌵'],
        cost: 350,
        growthMinutes: 120, // 2h
        growthSpeed: 'veryFast',
        description: '沙漠中的坚强，生长最快',
        owned: false,
        rarity: 'uncommon'
    },
    {
        id: 'sunflower',
        name: '向日葵',
        emoji: '🌻',
        stages: ['🌱', '🌿', '🌼', '🌻'],
        cost: 250,
        growthMinutes: 100, // 1h 40m
        growthSpeed: 'veryFast',
        description: '永远向阳，充满正能量',
        owned: false,
        rarity: 'uncommon'
    },
    {
        id: 'tulip',
        name: '郁金香',
        emoji: '🌷',
        stages: ['🌱', '🌿', '🌼', '🌷'],
        cost: 280,
        growthMinutes: 150, // 2.5h
        growthSpeed: 'fast',
        description: '高贵典雅的郁金香',
        owned: false,
        rarity: 'uncommon'
    },
    {
        id: 'bamboo',
        name: '竹子',
        emoji: '🎋',
        stages: ['🌱', '🌿', '🎍', '🎋'],
        cost: 450,
        growthMinutes: 240, // 4h
        growthSpeed: 'fast',
        description: '虚心有节，节节高升',
        owned: false,
        rarity: 'rare'
    },
    {
        id: 'oak',
        name: '橡树',
        emoji: '🌳',
        stages: ['🌱', '🌿', '🪴', '🌳'],
        cost: 200,
        growthMinutes: 360, // 6h
        growthSpeed: 'medium',
        description: '坚韧不拔的橡树，象征坚持',
        owned: false,
        rarity: 'common'
    },
    {
        id: 'pine',
        name: '松树',
        emoji: '🌲',
        stages: ['🌱', '🌿', '🌲', '🌲'],
        cost: 300,
        growthMinutes: 480, // 8h
        growthSpeed: 'medium',
        description: '四季常青的松树，永不言弃',
        owned: false,
        rarity: 'common'
    },
    {
        id: 'palm',
        name: '棕榈树',
        emoji: '🌴',
        stages: ['🌱', '🌿', '☘️', '🌴'],
        cost: 400,
        growthMinutes: 540, // 9h
        growthSpeed: 'medium',
        description: '热带风情棕榈，带来夏日活力',
        owned: false,
        rarity: 'rare'
    },
    {
        id: 'cherry',
        name: '樱花树',
        emoji: '🌸',
        stages: ['🌱', '🌷', '💮', '🌸'],
        cost: 500,
        growthMinutes: 720, // 12h
        growthSpeed: 'slow',
        description: '美丽的樱花，绽放专注之美',
        owned: false,
        rarity: 'legendary'
    },
    {
        id: 'rose',
        name: '玫瑰',
        emoji: '🌹',
        stages: ['🌱', '🌿', '🥀', '🌹'],
        cost: 600,
        growthMinutes: 900, // 15h
        growthSpeed: 'slow',
        description: '浪漫的玫瑰，专注也可以优雅',
        owned: false,
        rarity: 'legendary'
    },
    {
        id: 'christmas',
        name: '圣诞树',
        emoji: '🎄',
        stages: ['🌱', '🌲', '🎄', '🎄'],
        cost: 800,
        growthMinutes: 1440, // 24h
        growthSpeed: 'verySlow',
        description: '节日限定，需要长期坚持才能长成',
        owned: false,
        rarity: 'legendary'
    }
];


// Level Experience Requirements (Level 1-10)
export const LEVEL_EXP = [
    0,      // L1
    100,    // L2
    250,    // L3
    500,    // L4
    1000,   // L5
    2000,   // L6
    4000,   // L7
    8000,   // L8
    15000,  // L9
    30000,  // L10
];

// Achievements Definitions
export const ACHIEVEMENTS_LIST: Achievement[] = [
    { id: 'first_tree', name: '初生萌芽', description: '成功种下第一棵树', icon: '🌱', unlocked: false, condition: 'trees>=1' },
    { id: 'growing_forest', name: '小树林', description: '成功种下10棵树', icon: '🌿', unlocked: false, condition: 'trees>=10' },
    { id: 'forest_keeper', name: '森林守护者', description: '成功种下50棵树', icon: '🌳', unlocked: false, condition: 'trees>=50' },
    { id: 'focus_apprentice', name: '专注学徒', description: '累计专注60分钟', icon: '⏱️', unlocked: false, condition: 'minutes>=60' },
    { id: 'focus_master', name: '专注大师', description: '累计专注500分钟', icon: '🏆', unlocked: false, condition: 'minutes>=500' },
    { id: 'focus_legend', name: '专注传奇', description: '累计专注2000分钟', icon: '👑', unlocked: false, condition: 'minutes>=2000' },
    { id: 'marathon_focus', name: '马拉松专注', description: '单次专注60分钟', icon: '🎯', unlocked: false, condition: 'session>=60' },
    { id: 'early_bird', name: '早起的鸟儿', description: '在早上6点前开始专注', icon: '🌅', unlocked: false, condition: 'time<6' },
    { id: 'night_owl', name: '夜猫子', description: '在晚上11点后完成专注', icon: '🦉', unlocked: false, condition: 'time>23' },
    { id: 'coin_collector', name: '金币收藏家', description: '累计获得1000金币', icon: '💰', unlocked: false, condition: 'coins>=1000' },
    { id: 'rich_gardener', name: '富有的园丁', description: '累计获得5000金币', icon: '💎', unlocked: false, condition: 'coins>=5000' },
    { id: 'level_5', name: '成长之路', description: '达到5级', icon: '⭐', unlocked: false, condition: 'level>=5' },
    { id: 'level_10', name: '满级大佬', description: '达到10级', icon: '🌟', unlocked: false, condition: 'level>=10' },
    { id: 'perfect_week', name: '完美一周', description: '连续7天每天至少完成一次专注', icon: '📅', unlocked: false, condition: 'streak>=7' },
];

// Helper to simulate API delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const api = {
    // User
    fetchUser: async (): Promise<UserProfile> => {
        const data = await AsyncStorage.getItem(KEYS.USER);
        if (!data) {
            await AsyncStorage.setItem(KEYS.USER, JSON.stringify(INITIAL_USER));
            return INITIAL_USER;
        }
        return JSON.parse(data);
    },

    updateUser: async (updates: Partial<UserProfile>): Promise<UserProfile> => {
        const current = await api.fetchUser();
        const updated = { ...current, ...updates };
        await AsyncStorage.setItem(KEYS.USER, JSON.stringify(updated));
        return updated;
    },

    // Stats
    fetchStats: async (): Promise<FocusStats> => {
        const data = await AsyncStorage.getItem(KEYS.STATS);
        if (!data) {
            await AsyncStorage.setItem(KEYS.STATS, JSON.stringify(INITIAL_STATS));
            return INITIAL_STATS;
        }
        return JSON.parse(data);
    },

    // Tasks
    fetchTasks: async (): Promise<Task[]> => {
        const data = await AsyncStorage.getItem(KEYS.TASKS);
        return data ? JSON.parse(data) : [];
    },

    createTask: async (text: string, duration: number = 25): Promise<Task> => {
        const tasks = await api.fetchTasks();
        const newTask: Task = {
            id: Date.now().toString(),
            text,
            completed: false,
            createdAt: new Date().toISOString(),
            duration,
            focused_minutes: 0,
            completed_count: 0
        };
        await AsyncStorage.setItem(KEYS.TASKS, JSON.stringify([...tasks, newTask]));
        return newTask;
    },

    updateTask: async (id: string, updates: Partial<Task>): Promise<Task> => {
        const tasks = await api.fetchTasks();
        const index = tasks.findIndex(t => t.id === id);
        if (index === -1) throw new Error('Task not found');

        const updatedTask = { ...tasks[index], ...updates };
        tasks[index] = updatedTask;
        await AsyncStorage.setItem(KEYS.TASKS, JSON.stringify(tasks));
        return updatedTask;
    },

    deleteTask: async (id: string): Promise<void> => {
        const tasks = await api.fetchTasks();
        const filtered = tasks.filter(t => t.id !== id);
        await AsyncStorage.setItem(KEYS.TASKS, JSON.stringify(filtered));
    },

    // Forest / Records
    createFocusRecord: async (minutes: number, status: 'COMPLETED' | 'FAILED', treeType: string = 'default'): Promise<{
        record: TreeRecord;
        rewards: FocusRewards;
        user: UserProfile;
        newAchievements: Achievement[];
    }> => {
        // 1. Create Record
        const record: TreeRecord = {
            id: Date.now().toString(),
            treeType,
            startTime: new Date(Date.now() - minutes * 60000).toISOString(),
            duration: minutes,
            status,
            note: ''
        };

        const recordsRaw = await AsyncStorage.getItem(KEYS.FOCUS_RECORDS) || '[]';
        const records: TreeRecord[] = JSON.parse(recordsRaw);
        await AsyncStorage.setItem(KEYS.FOCUS_RECORDS, JSON.stringify([...records, record]));

        if (status === 'FAILED') {
            // Return minimal data for failed
            const user = await api.fetchUser();
            return { record, rewards: { coins: 0, exp: 0 }, user, newAchievements: [] };
        }

        // 2. Calculate Rewards (Updated Rule: 2 coins/min, 3 exp/min, 50 bonus)
        const coins = (minutes * 2) + 50;
        const exp = minutes * 3;

        // 3. Update User
        const user = await api.fetchUser();
        const newTotalExp = user.currentExp + exp;

        // Calculate new level
        let newLevel = 1;
        for (let i = LEVEL_EXP.length - 1; i >= 0; i--) {
            if (newTotalExp >= LEVEL_EXP[i]) {
                newLevel = i + 1;
                break;
            }
        }

        // Get exp required for NEXT level
        // If current level is 1 (index 0), next level is 2 (index 1). Exp req is LEVEL_EXP[1].
        // If max level (e.g. 10), next level req stays at max or null.
        const nextLevelExp = newLevel < LEVEL_EXP.length ? LEVEL_EXP[newLevel] : LEVEL_EXP[LEVEL_EXP.length - 1];

        const updatedUser = {
            ...user,
            coins: user.coins + coins,
            currentExp: newTotalExp,
            level: newLevel,
            nextLevelExp: nextLevelExp
        };
        await AsyncStorage.setItem(KEYS.USER, JSON.stringify(updatedUser));

        // 4. Update Stats
        const stats = await api.fetchStats();
        // Simplified stats update logic for MVP
        const updatedStats = {
            ...stats,
            totalMinutes: stats.totalMinutes + minutes,
            totalSessions: stats.totalSessions + 1,
            todayMinutes: stats.todayMinutes + minutes,
            // Streak logic would go here
        };
        await AsyncStorage.setItem(KEYS.STATS, JSON.stringify(updatedStats));

        return {
            record,
            rewards: { coins, exp },
            user: updatedUser,
            newAchievements: [] // Achievement logic to be implemented
        };
    },

    fetchForest: async (): Promise<{ completed: TreeRecord[], withered: TreeRecord[] }> => {
        const recordsRaw = await AsyncStorage.getItem(KEYS.FOCUS_RECORDS) || '[]';
        const records: TreeRecord[] = JSON.parse(recordsRaw);
        return {
            completed: records.filter(r => r.status === 'COMPLETED'),
            withered: records.filter(r => r.status === 'FAILED')
        };
    },

    // Tree Types / Shop
    fetchTreeTypes: async (): Promise<TreeType[]> => {
        const data = await AsyncStorage.getItem(KEYS.TREE_TYPES);
        if (!data) {
            await AsyncStorage.setItem(KEYS.TREE_TYPES, JSON.stringify(DEFAULT_TREE_TYPES));
            return DEFAULT_TREE_TYPES;
        }
        // Merge with default to ensure new types appear if not in storage
        const storedTrees: TreeType[] = JSON.parse(data);
        const mergedTrees = DEFAULT_TREE_TYPES.map(defaultTree => {
            const stored = storedTrees.find(t => t.id === defaultTree.id);
            return stored ? { ...defaultTree, owned: stored.owned } : defaultTree;
        });

        return mergedTrees;
    },

    buyTree: async (treeId: string): Promise<{ success: boolean; tree?: TreeType; remainingCoins: number }> => {
        const user = await api.fetchUser();
        const trees = await api.fetchTreeTypes();
        const treeIndex = trees.findIndex(t => t.id === treeId);

        if (treeIndex === -1) return { success: false, remainingCoins: user.coins };
        const tree = trees[treeIndex];

        if (user.coins >= tree.cost) {
            // Deduct coins
            const newUser = { ...user, coins: user.coins - tree.cost };
            await AsyncStorage.setItem(KEYS.USER, JSON.stringify(newUser));

            // Mark tree as owned
            trees[treeIndex].owned = true;
            await AsyncStorage.setItem(KEYS.TREE_TYPES, JSON.stringify(trees));

            return { success: true, tree: trees[treeIndex], remainingCoins: newUser.coins };
        }

        return { success: false, remainingCoins: user.coins };
    },

    // Achievements
    fetchAchievements: async (): Promise<Achievement[]> => {
        // In a real app, we would check status against conditions here
        // For now, return the static list
        // Dynamic unlock checking would happen here based on stats/user
        const stats = await api.fetchStats();
        const user = await api.fetchUser();

        // Simple mock unlock logic
        return ACHIEVEMENTS_LIST.map(ach => {
            let unlocked = false;
            // Very basic parsing for demo
            if (ach.condition.includes('trees>=')) {
                const target = parseInt(ach.condition.split('>=')[1]);
                unlocked = (stats.totalSessions || 0) >= target; // Approximation using sessions as trees
            } else if (ach.condition.includes('minutes>=')) {
                const target = parseInt(ach.condition.split('>=')[1]);
                unlocked = stats.totalMinutes >= target;
            } else if (ach.condition.includes('coins>=')) {
                const target = parseInt(ach.condition.split('>=')[1]);
                unlocked = user.coins >= target;
            } else if (ach.condition.includes('level>=')) {
                const target = parseInt(ach.condition.split('>=')[1]);
                unlocked = user.level >= target;
            }

            return { ...ach, unlocked };
        });
    },

    // Fetch all focus records
    fetchFocusRecords: async (): Promise<TreeRecord[]> => {
        const data = await AsyncStorage.getItem(KEYS.FOCUS_RECORDS);
        return data ? JSON.parse(data) : [];
    },

    // Delete a focus record
    deleteFocusRecord: async (recordId: string): Promise<void> => {
        const records = await api.fetchFocusRecords();
        const filtered = records.filter(r => r.id !== recordId);
        await AsyncStorage.setItem(KEYS.FOCUS_RECORDS, JSON.stringify(filtered));
    },

    // Export all data
    exportAllData: async (): Promise<object> => {
        const user = await api.fetchUser();
        const stats = await api.fetchStats();
        const tasks = await api.fetchTasks();
        const records = await api.fetchFocusRecords();
        const trees = await api.fetchTreeTypes();

        return {
            exportDate: new Date().toISOString(),
            user,
            stats,
            tasks,
            focusRecords: records,
            treeTypes: trees
        };
    },

    // Reset all data
    resetAllData: async (): Promise<void> => {
        await AsyncStorage.multiRemove([
            KEYS.USER,
            KEYS.STATS,
            KEYS.TASKS,
            KEYS.FOCUS_RECORDS,
            KEYS.TREE_TYPES,
            KEYS.ACHIEVEMENTS,
            KEYS.FOREST_MAP
        ]);
    }
};
