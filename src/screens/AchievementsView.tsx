
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { api } from '../services/api';
import { FocusStats, UserProfile, TreeRecord } from '../types';
import UserProfileHeader from '../components/UserProfileHeader';

interface AchievementItem {
    id: string;
    name: string;
    description: string;
    icon: string;
    unlocked: boolean;
    progress: number;
    target: number;
    category: 'focus' | 'streak' | 'forest' | 'special';
}

export default function AchievementsView() {
    const [achievements, setAchievements] = useState<AchievementItem[]>([]);
    const [stats, setStats] = useState<FocusStats | null>(null);
    const [user, setUser] = useState<UserProfile | null>(null);
    const [forest, setForest] = useState<{ completed: TreeRecord[], withered: TreeRecord[] }>({ completed: [], withered: [] });
    const [refreshing, setRefreshing] = useState(false);

    const loadData = useCallback(async () => {
        try {
            const [statsData, userData, forestData] = await Promise.all([
                api.fetchStats(),
                api.fetchUser(),
                api.fetchForest()
            ]);
            setStats(statsData);
            setUser(userData);
            setForest(forestData);

            // Generate achievements based on real data
            const generatedAchievements = generateAchievements(statsData, userData, forestData);
            setAchievements(generatedAchievements);
        } catch (error) {
            console.error('Failed to load achievements:', error);
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const onRefresh = async () => {
        setRefreshing(true);
        await loadData();
        setRefreshing(false);
    };

    const generateAchievements = (
        stats: FocusStats,
        user: UserProfile,
        forest: { completed: TreeRecord[], withered: TreeRecord[] }
    ): AchievementItem[] => {
        const totalTrees = forest.completed.length;

        return [
            // Focus Achievements
            {
                id: 'first_focus',
                name: '初次专注',
                description: '完成你的第一次专注',
                icon: '🌱',
                unlocked: stats.totalSessions >= 1,
                progress: Math.min(stats.totalSessions, 1),
                target: 1,
                category: 'focus'
            },
            {
                id: 'focus_10',
                name: '专注新手',
                description: '累计完成10次专注',
                icon: '🌿',
                unlocked: stats.totalSessions >= 10,
                progress: Math.min(stats.totalSessions, 10),
                target: 10,
                category: 'focus'
            },
            {
                id: 'focus_50',
                name: '专注达人',
                description: '累计完成50次专注',
                icon: '🌳',
                unlocked: stats.totalSessions >= 50,
                progress: Math.min(stats.totalSessions, 50),
                target: 50,
                category: 'focus'
            },
            {
                id: 'focus_100',
                name: '专注大师',
                description: '累计完成100次专注',
                icon: '🏆',
                unlocked: stats.totalSessions >= 100,
                progress: Math.min(stats.totalSessions, 100),
                target: 100,
                category: 'focus'
            },
            // Time Achievements
            {
                id: 'hour_1',
                name: '第一小时',
                description: '累计专注满1小时',
                icon: '⏰',
                unlocked: stats.totalMinutes >= 60,
                progress: Math.min(stats.totalMinutes, 60),
                target: 60,
                category: 'focus'
            },
            {
                id: 'hour_10',
                name: '十小时坚持',
                description: '累计专注满10小时',
                icon: '⏱️',
                unlocked: stats.totalMinutes >= 600,
                progress: Math.min(stats.totalMinutes, 600),
                target: 600,
                category: 'focus'
            },
            // Streak Achievements
            {
                id: 'streak_3',
                name: '三日连胜',
                description: '连续3天保持专注',
                icon: '🔥',
                unlocked: stats.longestStreak >= 3,
                progress: Math.min(stats.longestStreak, 3),
                target: 3,
                category: 'streak'
            },
            {
                id: 'streak_7',
                name: '一周坚持',
                description: '连续7天保持专注',
                icon: '💪',
                unlocked: stats.longestStreak >= 7,
                progress: Math.min(stats.longestStreak, 7),
                target: 7,
                category: 'streak'
            },
            {
                id: 'streak_30',
                name: '月度达人',
                description: '连续30天保持专注',
                icon: '👑',
                unlocked: stats.longestStreak >= 30,
                progress: Math.min(stats.longestStreak, 30),
                target: 30,
                category: 'streak'
            },
            // Forest Achievements
            {
                id: 'forest_5',
                name: '小树林',
                description: '种下5棵树',
                icon: '🌲',
                unlocked: totalTrees >= 5,
                progress: Math.min(totalTrees, 5),
                target: 5,
                category: 'forest'
            },
            {
                id: 'forest_20',
                name: '茂密森林',
                description: '种下20棵树',
                icon: '🌳',
                unlocked: totalTrees >= 20,
                progress: Math.min(totalTrees, 20),
                target: 20,
                category: 'forest'
            },
            {
                id: 'forest_100',
                name: '森林守护者',
                description: '种下100棵树',
                icon: '🏞️',
                unlocked: totalTrees >= 100,
                progress: Math.min(totalTrees, 100),
                target: 100,
                category: 'forest'
            },
            // Level Achievements
            {
                id: 'level_5',
                name: '初级专注者',
                description: '达到5级',
                icon: '⭐',
                unlocked: user.level >= 5,
                progress: Math.min(user.level, 5),
                target: 5,
                category: 'special'
            },
            {
                id: 'level_10',
                name: '资深专注者',
                description: '达到10级',
                icon: '🌟',
                unlocked: user.level >= 10,
                progress: Math.min(user.level, 10),
                target: 10,
                category: 'special'
            },
            // Coins Achievement
            {
                id: 'coins_500',
                name: '小富翁',
                description: '累计获得500金币',
                icon: '💰',
                unlocked: user.coins >= 500,
                progress: Math.min(user.coins, 500),
                target: 500,
                category: 'special'
            },
        ];
    };

    const unlockedCount = achievements.filter(a => a.unlocked).length;
    const totalCount = achievements.length;

    const getCategoryTitle = (category: string) => {
        switch (category) {
            case 'focus': return '🎯 专注成就';
            case 'streak': return '🔥 连续成就';
            case 'forest': return '🌲 森林成就';
            case 'special': return '✨ 特殊成就';
            default: return '成就';
        }
    };

    const groupedAchievements = achievements.reduce((acc, achievement) => {
        if (!acc[achievement.category]) {
            acc[achievement.category] = [];
        }
        acc[achievement.category].push(achievement);
        return acc;
    }, {} as Record<string, AchievementItem[]>);

    return (
        <View style={styles.container}>
            <LinearGradient colors={['#dcfce7', '#f0fdf4']} style={StyleSheet.absoluteFillObject} />

            {/* User Profile Header */}
            <UserProfileHeader />

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#10b981" />}
            >
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.title}>成就</Text>
                    <Text style={styles.subtitle}>
                        已解锁 {unlockedCount} / {totalCount}
                    </Text>
                </View>

                {/* Progress Overview */}
                <View style={styles.progressCard}>
                    <View style={styles.progressBar}>
                        <View style={[styles.progressFill, { width: `${(unlockedCount / totalCount) * 100}%` }]} />
                    </View>
                    <Text style={styles.progressText}>
                        完成度 {Math.round((unlockedCount / totalCount) * 100)}%
                    </Text>
                </View>

                {/* Achievement Categories */}
                {Object.entries(groupedAchievements).map(([category, items]) => (
                    <View key={category} style={styles.categorySection}>
                        <Text style={styles.categoryTitle}>{getCategoryTitle(category)}</Text>
                        {items.map((achievement) => (
                            <View
                                key={achievement.id}
                                style={[
                                    styles.achievementCard,
                                    achievement.unlocked && styles.achievementUnlocked
                                ]}
                            >
                                <View style={[
                                    styles.iconContainer,
                                    achievement.unlocked ? styles.iconUnlocked : styles.iconLocked
                                ]}>
                                    <Text style={styles.achievementIcon}>
                                        {achievement.unlocked ? achievement.icon : '🔒'}
                                    </Text>
                                </View>
                                <View style={styles.achievementContent}>
                                    <Text style={[
                                        styles.achievementName,
                                        !achievement.unlocked && styles.textLocked
                                    ]}>
                                        {achievement.name}
                                    </Text>
                                    <Text style={styles.achievementDescription}>
                                        {achievement.description}
                                    </Text>
                                    {!achievement.unlocked && (
                                        <View style={styles.miniProgressContainer}>
                                            <View style={styles.miniProgressBar}>
                                                <View style={[
                                                    styles.miniProgressFill,
                                                    { width: `${(achievement.progress / achievement.target) * 100}%` }
                                                ]} />
                                            </View>
                                            <Text style={styles.miniProgressText}>
                                                {achievement.progress} / {achievement.target}
                                            </Text>
                                        </View>
                                    )}
                                </View>
                                {achievement.unlocked && (
                                    <Text style={styles.checkmark}>✓</Text>
                                )}
                            </View>
                        ))}
                    </View>
                ))}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    scrollView: { flex: 1 },
    scrollContent: { paddingTop: 16, paddingBottom: 100 },
    header: { paddingHorizontal: 24, marginBottom: 20 },
    title: { fontSize: 28, fontWeight: '900', color: '#064e3b' },
    subtitle: { fontSize: 14, color: '#6ee7b7', marginTop: 4 },

    progressCard: {
        marginHorizontal: 24,
        backgroundColor: 'white',
        borderRadius: 16,
        padding: 16,
        marginBottom: 24,
    },
    progressBar: {
        height: 12,
        backgroundColor: '#e5e7eb',
        borderRadius: 6,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        backgroundColor: '#10b981',
        borderRadius: 6,
    },
    progressText: {
        fontSize: 12,
        color: '#6b7280',
        marginTop: 8,
        textAlign: 'center',
    },

    categorySection: { marginBottom: 24 },
    categoryTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#1f2937',
        paddingHorizontal: 24,
        marginBottom: 12,
    },

    achievementCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'white',
        marginHorizontal: 24,
        borderRadius: 16,
        padding: 16,
        marginBottom: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    achievementUnlocked: {
        backgroundColor: '#f0fdf4',
        borderWidth: 1,
        borderColor: '#10b981',
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    iconUnlocked: { backgroundColor: '#d1fae5' },
    iconLocked: { backgroundColor: '#f3f4f6' },
    achievementIcon: { fontSize: 24 },
    achievementContent: { flex: 1 },
    achievementName: { fontSize: 16, fontWeight: 'bold', color: '#1f2937' },
    textLocked: { color: '#9ca3af' },
    achievementDescription: { fontSize: 12, color: '#6b7280', marginTop: 2 },
    checkmark: {
        fontSize: 20,
        color: '#10b981',
        fontWeight: 'bold',
        marginLeft: 8,
    },

    miniProgressContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
    },
    miniProgressBar: {
        flex: 1,
        height: 6,
        backgroundColor: '#e5e7eb',
        borderRadius: 3,
        overflow: 'hidden',
        marginRight: 8,
    },
    miniProgressFill: {
        height: '100%',
        backgroundColor: '#10b981',
        borderRadius: 3,
    },
    miniProgressText: {
        fontSize: 11,
        color: '#9ca3af',
        minWidth: 50,
    },
});
