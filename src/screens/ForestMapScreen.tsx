
import React, { useState, useEffect, useCallback } from 'react';
import {
    View, Text, ScrollView, TouchableOpacity, StyleSheet,
    RefreshControl, Dimensions, Alert
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../services/api';
import { TreeRecord } from '../types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const TREE_SIZE = (SCREEN_WIDTH - 60) / 5;

export default function ForestMapScreen() {
    const [records, setRecords] = useState<TreeRecord[]>([]);
    const [refreshing, setRefreshing] = useState(false);
    const [viewMode, setViewMode] = useState<'all' | 'month' | 'week'>('all');
    const [stats, setStats] = useState({ total: 0, success: 0, failed: 0 });

    const loadRecords = useCallback(async () => {
        try {
            const data = await api.fetchFocusRecords();

            // Filter based on view mode
            let filtered = data;
            const now = new Date();

            if (viewMode === 'week') {
                const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                filtered = data.filter(r => new Date(r.startTime) >= weekAgo);
            } else if (viewMode === 'month') {
                const monthAgo = new Date(now.getFullYear(), now.getMonth(), 1);
                filtered = data.filter(r => new Date(r.startTime) >= monthAgo);
            }

            setRecords(filtered);

            const successful = filtered.filter(r => r.status === 'COMPLETED');
            setStats({
                total: filtered.length,
                success: successful.length,
                failed: filtered.length - successful.length
            });
        } catch (error) {
            console.error('Failed to load records:', error);
        }
    }, [viewMode]);

    useFocusEffect(
        useCallback(() => {
            loadRecords();
        }, [loadRecords])
    );

    const onRefresh = async () => {
        setRefreshing(true);
        await loadRecords();
        setRefreshing(false);
    };

    const getTreeEmoji = (record: TreeRecord) => {
        if (record.status === 'FAILED') return '🥀';
        // Map tree type to emoji
        const treeEmojis: { [key: string]: string } = {
            'default': '🌳',
            'bonsai': '🪴',
            'pine': '🌲',
            'palm': '🌴',
            'cactus': '🌵',
            'cherry': '🌸',
            'maple': '🍁',
        };
        return treeEmojis[record.treeType] || '🌳';
    };

    const successRate = stats.total > 0 ? Math.round((stats.success / stats.total) * 100) : 0;

    return (
        <View style={styles.container}>
            <LinearGradient colors={['#dcfce7', '#f0fdf4']} style={StyleSheet.absoluteFillObject} />

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#10b981" />}
            >
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.title}>我的森林</Text>
                    <Text style={styles.subtitle}>记录每一次专注的成长</Text>
                </View>

                {/* Stats Overview */}
                <View style={styles.statsCard}>
                    <View style={styles.statItem}>
                        <Text style={styles.statValue}>{stats.total}</Text>
                        <Text style={styles.statLabel}>总计</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statItem}>
                        <Text style={[styles.statValue, { color: '#10b981' }]}>{stats.success}</Text>
                        <Text style={styles.statLabel}>成功</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statItem}>
                        <Text style={[styles.statValue, { color: '#ef4444' }]}>{stats.failed}</Text>
                        <Text style={styles.statLabel}>枯萎</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statItem}>
                        <Text style={[styles.statValue, { color: '#f59e0b' }]}>{successRate}%</Text>
                        <Text style={styles.statLabel}>成功率</Text>
                    </View>
                </View>

                {/* View Mode Toggle */}
                <View style={styles.viewModeContainer}>
                    {(['all', 'month', 'week'] as const).map(mode => (
                        <TouchableOpacity
                            key={mode}
                            style={[styles.viewModeButton, viewMode === mode && styles.viewModeButtonActive]}
                            onPress={() => setViewMode(mode)}
                        >
                            <Text style={[styles.viewModeText, viewMode === mode && styles.viewModeTextActive]}>
                                {mode === 'all' ? '全部' : mode === 'month' ? '本月' : '本周'}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Forest Grid */}
                <View style={styles.forestContainer}>
                    <View style={styles.forestGround}>
                        {records.length === 0 ? (
                            <View style={styles.emptyState}>
                                <Text style={styles.emptyEmoji}>🌱</Text>
                                <Text style={styles.emptyText}>还没有树木</Text>
                                <Text style={styles.emptySubtext}>完成专注任务来种下第一棵树吧</Text>
                            </View>
                        ) : (
                            <View style={styles.treeGrid}>
                                {records.map((record, index) => (
                                    <TouchableOpacity
                                        key={record.id}
                                        style={styles.treeItem}
                                        onPress={() => {
                                            const date = new Date(record.startTime);
                                            Alert.alert(
                                                record.status === 'COMPLETED' ? '🌳 健康的树' : '🥀 枯萎的树',
                                                `时间: ${date.toLocaleDateString()} ${date.toLocaleTimeString()}\n` +
                                                `时长: ${record.duration} 分钟\n` +
                                                `状态: ${record.status === 'COMPLETED' ? '成功' : '失败'}`
                                            );
                                        }}
                                    >
                                        <Text style={[
                                            styles.treeEmoji,
                                            record.status === 'FAILED' && styles.treeEmojiDead
                                        ]}>
                                            {getTreeEmoji(record)}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}
                    </View>
                </View>

                {/* Legend */}
                <View style={styles.legend}>
                    <View style={styles.legendItem}>
                        <Text style={styles.legendEmoji}>🌳</Text>
                        <Text style={styles.legendText}>成功种植</Text>
                    </View>
                    <View style={styles.legendItem}>
                        <Text style={styles.legendEmoji}>🥀</Text>
                        <Text style={styles.legendText}>已枯萎</Text>
                    </View>
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    scrollView: { flex: 1 },
    scrollContent: { paddingTop: 60, paddingBottom: 100 },

    header: { paddingHorizontal: 24, marginBottom: 20 },
    title: { fontSize: 26, fontWeight: '900', color: '#064e3b' },
    subtitle: { fontSize: 13, color: '#6ee7b7', marginTop: 4 },

    statsCard: {
        marginHorizontal: 24,
        backgroundColor: 'white',
        borderRadius: 20,
        padding: 20,
        flexDirection: 'row',
        justifyContent: 'space-around',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
        marginBottom: 16,
    },
    statItem: { alignItems: 'center' },
    statValue: { fontSize: 24, fontWeight: '900', color: '#1f2937' },
    statLabel: { fontSize: 11, color: '#6b7280', marginTop: 4 },
    statDivider: { width: 1, backgroundColor: '#e5e7eb' },

    viewModeContainer: {
        flexDirection: 'row',
        marginHorizontal: 24,
        backgroundColor: 'white',
        borderRadius: 12,
        padding: 4,
        marginBottom: 20,
    },
    viewModeButton: {
        flex: 1,
        paddingVertical: 10,
        borderRadius: 10,
        alignItems: 'center',
    },
    viewModeButtonActive: { backgroundColor: '#10b981' },
    viewModeText: { fontSize: 13, fontWeight: '600', color: '#6b7280' },
    viewModeTextActive: { color: 'white' },

    forestContainer: {
        marginHorizontal: 24,
        backgroundColor: 'rgba(255,255,255,0.8)',
        borderRadius: 24,
        padding: 16,
        minHeight: 300,
    },
    forestGround: {
        backgroundColor: 'rgba(34, 197, 94, 0.1)',
        borderRadius: 16,
        padding: 16,
        minHeight: 250,
    },

    emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
    emptyEmoji: { fontSize: 64, marginBottom: 16 },
    emptyText: { fontSize: 18, fontWeight: 'bold', color: '#6b7280' },
    emptySubtext: { fontSize: 13, color: '#9ca3af', marginTop: 8 },

    treeGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    treeItem: {
        width: TREE_SIZE,
        height: TREE_SIZE,
        justifyContent: 'center',
        alignItems: 'center',
    },
    treeEmoji: { fontSize: 28 },
    treeEmojiDead: { opacity: 0.5 },

    legend: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 24,
        marginTop: 16,
        paddingHorizontal: 24,
    },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    legendEmoji: { fontSize: 18 },
    legendText: { fontSize: 12, color: '#6b7280' },
});
