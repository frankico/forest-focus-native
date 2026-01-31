
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl, TouchableOpacity, Share, Alert, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { api } from '../services/api';
import { FocusStats, UserProfile, TreeRecord } from '../types';
import UserProfileHeader from '../components/UserProfileHeader';

const WEEKDAY_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const SCREEN_WIDTH = Dimensions.get('window').width;

// 树种映射
const TREE_NAMES: Record<string, { name: string; emoji: string }> = {
    'default': { name: '小树苗', emoji: '🌳' },
    'bonsai': { name: '盆栽', emoji: '🪴' },
    'cactus': { name: '仙人掌', emoji: '🌵' },
    'pine': { name: '松树', emoji: '🌲' },
    'palm': { name: '棕榈树', emoji: '🌴' },
};

export default function StatsView() {
    const [stats, setStats] = useState<FocusStats | null>(null);
    const [user, setUser] = useState<UserProfile | null>(null);
    const [forest, setForest] = useState<{ completed: TreeRecord[], withered: TreeRecord[] }>({ completed: [], withered: [] });
    const [refreshing, setRefreshing] = useState(false);
    const [weeklyMinutes, setWeeklyMinutes] = useState<number[]>([0, 0, 0, 0, 0, 0, 0]);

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

            // 计算每周数据
            const now = new Date();
            const weekStart = new Date(now);
            weekStart.setDate(now.getDate() - now.getDay() + 1);
            weekStart.setHours(0, 0, 0, 0);

            const weekly = [0, 0, 0, 0, 0, 0, 0];
            forestData.completed.forEach((record: TreeRecord) => {
                const recordDate = new Date(record.startTime);
                if (recordDate >= weekStart) {
                    const dayOfWeek = (recordDate.getDay() + 6) % 7; // 转换为周一=0
                    weekly[dayOfWeek] += record.duration;
                }
            });
            setWeeklyMinutes(weekly);
        } catch (error) {
            console.error('Failed to load stats:', error);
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

    // 计算树种分布
    const treeDistribution = useMemo(() => {
        const distribution: Record<string, number> = {};
        forest.completed.forEach((record) => {
            const treeId = record.treeType || 'default';
            distribution[treeId] = (distribution[treeId] || 0) + 1;
        });
        return Object.entries(distribution)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);
    }, [forest.completed]);

    // 计算成功率
    const successRate = useMemo(() => {
        const total = forest.completed.length + forest.withered.length;
        return total > 0 ? Math.round((forest.completed.length / total) * 100) : 0;
    }, [forest]);

    // 本周趋势图最大值
    const maxWeeklyMinutes = useMemo(() => {
        return Math.max(...weeklyMinutes, 1);
    }, [weeklyMinutes]);

    // 导出周报
    const exportReport = async () => {
        if (!stats || !user) return;

        const now = new Date();
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - now.getDay() + 1);

        const report = `
🌲 专注森林 周报
━━━━━━━━━━━━━━━━━━━━

📅 ${weekStart.toLocaleDateString()} - ${now.toLocaleDateString()}

📊 本周数据
• 总专注时长：${weeklyMinutes.reduce((a, b) => a + b, 0)} 分钟
• 今日专注：${stats.todayMinutes} 分钟
• 连续天数：${stats.currentStreak} 天
• 成功率：${successRate}%

🌳 累计成就
• 总专注时长：${stats.totalMinutes} 分钟
• 种植树木：${forest.completed.length} 棵
• 等级：Lv.${user.level}

📈 每日专注
${WEEKDAY_LABELS.map((day, i) => `${day}: ${weeklyMinutes[i]} 分钟`).join('\n')}

━━━━━━━━━━━━━━━━━━━━
继续保持，你的森林在成长！🌲
        `.trim();

        try {
            await Share.share({ message: report });
        } catch (error) {
            Alert.alert('分享失败', '无法分享周报');
        }
    };

    const formatTime = (minutes: number) => {
        if (minutes < 60) return `${minutes}分钟`;
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return mins > 0 ? `${hours}小时${mins}分钟` : `${hours}小时`;
    };

    if (!stats || !user) {
        return (
            <View style={styles.container}>
                <LinearGradient colors={['#dcfce7', '#f0fdf4']} style={StyleSheet.absoluteFillObject} />
                <View style={styles.loadingContainer}>
                    <Text style={styles.loadingText}>加载中...</Text>
                </View>
            </View>
        );
    }

    const todayDayOfWeek = (new Date().getDay() + 6) % 7;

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
                    <View>
                        <Text style={styles.title}>成长统计</Text>
                        <Text style={styles.subtitle}>见证森林的一点一滴</Text>
                    </View>
                    <TouchableOpacity style={styles.exportButton} onPress={exportReport}>
                        <Text style={styles.exportIcon}>📋</Text>
                        <Text style={styles.exportText}>导出周报</Text>
                    </TouchableOpacity>
                </View>

                {/* 本周趋势图 */}
                <View style={styles.chartCard}>
                    <View style={styles.chartHeader}>
                        <Text style={styles.chartTitle}>📊 本周趋势</Text>
                        <Text style={styles.chartSubtitle}>
                            共 {weeklyMinutes.reduce((a, b) => a + b, 0)} 分钟
                        </Text>
                    </View>
                    <View style={styles.barChart}>
                        {weeklyMinutes.map((minutes, index) => {
                            const height = Math.max((minutes / maxWeeklyMinutes) * 100, minutes > 0 ? 8 : 0);
                            const isToday = index === todayDayOfWeek;
                            return (
                                <View key={index} style={styles.barColumn}>
                                    {minutes > 0 && (
                                        <Text style={styles.barValue}>{minutes}</Text>
                                    )}
                                    <View
                                        style={[
                                            styles.bar,
                                            { height },
                                            isToday ? styles.barToday : styles.barNormal
                                        ]}
                                    />
                                    <Text style={[styles.barLabel, isToday && styles.barLabelToday]}>
                                        {WEEKDAY_LABELS[index]}
                                    </Text>
                                </View>
                            );
                        })}
                    </View>
                </View>

                {/* User Level Card */}
                <View style={styles.levelCard}>
                    <View style={styles.levelHeader}>
                        <Text style={styles.avatar}>{user.avatar}</Text>
                        <View style={styles.levelInfo}>
                            <Text style={styles.userName}>{user.name}</Text>
                            <Text style={styles.levelText}>Lv.{user.level}</Text>
                        </View>

                    </View>
                    <View style={styles.expBar}>
                        <View style={[styles.expFill, { width: `${(user.currentExp / user.nextLevelExp) * 100}%` }]} />
                    </View>
                    <Text style={styles.expText}>{user.currentExp} / {user.nextLevelExp} EXP</Text>
                </View>

                {/* Stats Cards Row 1 */}
                <View style={styles.statsRow}>
                    <View style={styles.statCard}>
                        <Text style={styles.statEmoji}>⏱️</Text>
                        <Text style={styles.statValue}>{stats.todayMinutes}</Text>
                        <Text style={styles.statLabel}>今日专注</Text>
                    </View>
                    <View style={styles.statCard}>
                        <Text style={styles.statEmoji}>🌳</Text>
                        <Text style={styles.statValue}>{forest.completed.length}</Text>
                        <Text style={styles.statLabel}>完全成长</Text>
                    </View>
                </View>

                {/* Stats Cards Row 2 */}
                <View style={styles.statsRow}>
                    <View style={styles.statCardSmall}>
                        <Text style={styles.statEmojiSmall}>🔥</Text>
                        <Text style={styles.statValueSmall}>{stats.currentStreak}</Text>
                        <Text style={styles.statLabelSmall}>连续天数</Text>
                    </View>
                    <View style={styles.statCardSmall}>
                        <Text style={styles.statEmojiSmall}>⏱️</Text>
                        <Text style={styles.statValueSmall}>{stats.totalMinutes}</Text>
                        <Text style={styles.statLabelSmall}>总时长</Text>
                    </View>
                    <View style={styles.statCardSmall}>
                        <Text style={styles.statEmojiSmall}>📈</Text>
                        <Text style={styles.statValueSmall}>{successRate}%</Text>
                        <Text style={styles.statLabelSmall}>成功率</Text>
                    </View>
                </View>

                {/* 树种分布 */}
                {treeDistribution.length > 0 && (
                    <View style={styles.distributionCard}>
                        <Text style={styles.sectionTitle}>🌲 最常种植</Text>
                        {treeDistribution.map(([treeId, count], index) => {
                            const percentage = (count / forest.completed.length) * 100;
                            const treeInfo = TREE_NAMES[treeId] || { name: treeId, emoji: '🌱' };
                            return (
                                <View key={treeId} style={styles.distributionItem}>
                                    <Text style={styles.distributionRank}>
                                        {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '🌱'}
                                    </Text>
                                    <View style={styles.distributionInfo}>
                                        <View style={styles.distributionHeader}>
                                            <Text style={styles.distributionName}>
                                                {treeInfo.emoji} {treeInfo.name}
                                            </Text>
                                            <Text style={styles.distributionCount}>
                                                {count}棵 ({percentage.toFixed(0)}%)
                                            </Text>
                                        </View>
                                        <View style={styles.distributionBar}>
                                            <View style={[styles.distributionFill, { width: `${percentage}%` }]} />
                                        </View>
                                    </View>
                                </View>
                            );
                        })}
                    </View>
                )}

                {/* 效率卡片 */}
                <View style={styles.efficiencyCard}>
                    <Text style={styles.efficiencyTitle}>专注效率</Text>
                    <View style={styles.efficiencyRow}>
                        <View style={styles.efficiencyStat}>
                            <Text style={styles.efficiencyValue}>{successRate}%</Text>
                            <Text style={styles.efficiencyLabel}>成功率</Text>
                        </View>
                        <View style={styles.efficiencyDivider} />
                        <View style={styles.efficiencyStat}>
                            <Text style={styles.efficiencyValue}>{forest.withered.length}</Text>
                            <Text style={styles.efficiencyLabel}>失败次数</Text>
                        </View>
                    </View>
                </View>

                {/* Recent Trees */}
                {forest.completed.length > 0 && (
                    <View style={styles.recentCard}>
                        <Text style={styles.sectionTitle}>最近种下的生命</Text>
                        {forest.completed.slice(-5).reverse().map((record) => (
                            <View key={record.id} style={styles.recentItem}>
                                <View style={styles.recentLeft}>
                                    <Text style={styles.recentEmoji}>
                                        {record.status === 'COMPLETED' ? '🌳' : '🥀'}
                                    </Text>
                                    <View>
                                        <Text style={styles.recentDuration}>{record.duration} 分钟</Text>
                                        <Text style={styles.recentTime}>
                                            {new Date(record.startTime).toLocaleString()}
                                        </Text>
                                    </View>
                                </View>
                                <View style={[
                                    styles.statusBadge,
                                    record.status === 'COMPLETED' ? styles.statusSuccess : styles.statusFail
                                ]}>
                                    <Text style={[
                                        styles.statusText,
                                        record.status === 'COMPLETED' ? styles.statusTextSuccess : styles.statusTextFail
                                    ]}>
                                        {record.status === 'COMPLETED' ? 'Done' : 'Fail'}
                                    </Text>
                                </View>
                            </View>
                        ))}
                    </View>
                )}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    loadingText: { fontSize: 16, color: '#6b7280' },
    scrollView: { flex: 1 },
    scrollContent: { paddingTop: 16, paddingBottom: 100 },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        paddingHorizontal: 24,
        marginBottom: 20
    },
    title: { fontSize: 26, fontWeight: '900', color: '#064e3b' },
    subtitle: { fontSize: 13, color: '#6ee7b7', marginTop: 4 },
    exportButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#d1fae5',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 12,
        gap: 6,
    },
    exportIcon: { fontSize: 16 },
    exportText: { fontSize: 12, fontWeight: '700', color: '#065f46' },

    // Chart Card
    chartCard: {
        marginHorizontal: 24,
        backgroundColor: 'white',
        borderRadius: 20,
        padding: 20,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    chartHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
    chartTitle: { fontSize: 14, fontWeight: '700', color: '#065f46' },
    chartSubtitle: { fontSize: 12, color: '#6ee7b7' },
    barChart: { flexDirection: 'row', height: 120, alignItems: 'flex-end', justifyContent: 'space-between' },
    barColumn: { flex: 1, alignItems: 'center' },
    barValue: { fontSize: 10, fontWeight: '600', color: '#10b981', marginBottom: 4 },
    bar: { width: '70%', borderTopLeftRadius: 4, borderTopRightRadius: 4 },
    barNormal: { backgroundColor: '#d1fae5' },
    barToday: { backgroundColor: '#10b981' },
    barLabel: { fontSize: 10, color: '#9ca3af', marginTop: 8 },
    barLabelToday: { fontWeight: '700', color: '#10b981' },

    // Level Card
    levelCard: {
        marginHorizontal: 24,
        backgroundColor: 'white',
        borderRadius: 20,
        padding: 20,
        marginBottom: 16,
    },
    levelHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
    avatar: { fontSize: 40, marginRight: 12 },
    levelInfo: { flex: 1 },
    userName: { fontSize: 18, fontWeight: 'bold', color: '#1f2937' },
    levelText: { fontSize: 14, color: '#10b981', fontWeight: '600' },

    expBar: { height: 8, backgroundColor: '#e5e7eb', borderRadius: 4, overflow: 'hidden' },
    expFill: { height: '100%', backgroundColor: '#10b981', borderRadius: 4 },
    expText: { fontSize: 12, color: '#6b7280', marginTop: 6, textAlign: 'right' },

    // Stats Row
    statsRow: { flexDirection: 'row', paddingHorizontal: 24, marginBottom: 12, gap: 12 },
    statCard: {
        flex: 1,
        backgroundColor: 'white',
        borderRadius: 16,
        padding: 16,
        alignItems: 'center',
    },
    statEmoji: { fontSize: 28, marginBottom: 8 },
    statValue: { fontSize: 24, fontWeight: '900', color: '#064e3b' },
    statLabel: { fontSize: 11, color: '#6b7280', marginTop: 4, fontWeight: '600' },
    statCardSmall: {
        flex: 1,
        backgroundColor: '#f0fdf4',
        borderRadius: 16,
        padding: 12,
        alignItems: 'center',
    },
    statEmojiSmall: { fontSize: 20, marginBottom: 4 },
    statValueSmall: { fontSize: 18, fontWeight: '900', color: '#064e3b' },
    statLabelSmall: { fontSize: 8, color: '#6b7280', marginTop: 2, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },

    // Distribution Card
    distributionCard: {
        marginHorizontal: 24,
        backgroundColor: 'white',
        borderRadius: 20,
        padding: 20,
        marginBottom: 16,
    },
    sectionTitle: { fontSize: 14, fontWeight: '700', color: '#065f46', marginBottom: 16 },
    distributionItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 12 },
    distributionRank: { fontSize: 20 },
    distributionInfo: { flex: 1 },
    distributionHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
    distributionName: { fontSize: 13, fontWeight: '600', color: '#374151' },
    distributionCount: { fontSize: 12, color: '#6b7280' },
    distributionBar: { height: 6, backgroundColor: '#f3f4f6', borderRadius: 3, overflow: 'hidden' },
    distributionFill: { height: '100%', backgroundColor: '#10b981', borderRadius: 3 },

    // Efficiency Card
    efficiencyCard: {
        marginHorizontal: 24,
        backgroundColor: '#064e3b',
        borderRadius: 24,
        padding: 24,
        marginBottom: 16,
    },
    efficiencyTitle: { fontSize: 11, fontWeight: '700', color: '#6ee7b7', textTransform: 'uppercase', letterSpacing: 2, marginBottom: 16 },
    efficiencyRow: { flexDirection: 'row', alignItems: 'center' },
    efficiencyStat: { flex: 1, alignItems: 'center' },
    efficiencyValue: { fontSize: 36, fontWeight: '900', color: 'white' },
    efficiencyLabel: { fontSize: 10, fontWeight: '600', color: '#6ee7b7', textTransform: 'uppercase', letterSpacing: 1, marginTop: 4 },
    efficiencyDivider: { width: 1, height: 50, backgroundColor: '#065f46' },

    // Recent Card
    recentCard: {
        marginHorizontal: 24,
        backgroundColor: 'white',
        borderRadius: 20,
        padding: 20,
    },
    recentItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: 'rgba(240, 253, 244, 0.5)',
        padding: 12,
        borderRadius: 16,
        marginBottom: 8,
    },
    recentLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    recentEmoji: { fontSize: 24 },
    recentDuration: { fontSize: 14, fontWeight: '700', color: '#064e3b' },
    recentTime: { fontSize: 10, color: '#6b7280', marginTop: 2 },
    statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
    statusSuccess: { backgroundColor: '#d1fae5' },
    statusFail: { backgroundColor: '#fee2e2' },
    statusText: { fontSize: 10, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 1 },
    statusTextSuccess: { color: '#10b981' },
    statusTextFail: { color: '#ef4444' },
});
