
import React, { useState, useCallback } from 'react';
import {
    View, Text, ScrollView, TouchableOpacity, StyleSheet,
    RefreshControl, Alert, Vibration
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../services/api';
import { TreeRecord } from '../types';

export default function HistoryScreen() {
    const [records, setRecords] = useState<TreeRecord[]>([]);
    const [refreshing, setRefreshing] = useState(false);
    const [filter, setFilter] = useState<'all' | 'success' | 'failed'>('all');

    const loadRecords = useCallback(async () => {
        try {
            const data = await api.fetchFocusRecords();
            // Sort by date descending
            data.sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
            setRecords(data);
        } catch (error) {
            console.error('Failed to load records:', error);
        }
    }, []);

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

    const filteredRecords = records.filter(r => {
        if (filter === 'all') return true;
        if (filter === 'success') return r.status === 'COMPLETED';
        return r.status === 'FAILED';
    });

    const handleDeleteRecord = (record: TreeRecord) => {
        Vibration.vibrate(20);
        Alert.alert(
            '删除记录',
            '确定要删除这条专注记录吗？',
            [
                { text: '取消', style: 'cancel' },
                {
                    text: '删除',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await api.deleteFocusRecord(record.id);
                            loadRecords();
                        } catch (error) {
                            Alert.alert('删除失败', '请稍后重试');
                        }
                    }
                }
            ]
        );
    };

    const getTreeEmoji = (treeType: string, status: string) => {
        if (status === 'FAILED') return '🥀';
        const treeEmojis: { [key: string]: string } = {
            'default': '🌳',
            'bonsai': '🪴',
            'pine': '🌲',
            'palm': '🌴',
            'cactus': '🌵',
        };
        return treeEmojis[treeType] || '🌳';
    };

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr);
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        if (date.toDateString() === today.toDateString()) {
            return `今天 ${date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`;
        } else if (date.toDateString() === yesterday.toDateString()) {
            return `昨天 ${date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`;
        } else {
            return date.toLocaleDateString('zh-CN', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        }
    };

    // Group records by date
    const groupedRecords: { [key: string]: TreeRecord[] } = {};
    filteredRecords.forEach(record => {
        const dateKey = new Date(record.startTime).toDateString();
        if (!groupedRecords[dateKey]) {
            groupedRecords[dateKey] = [];
        }
        groupedRecords[dateKey].push(record);
    });

    const totalMinutes = filteredRecords
        .filter(r => r.status === 'COMPLETED')
        .reduce((sum, r) => sum + r.duration, 0);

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
                    <Text style={styles.title}>专注历史</Text>
                    <Text style={styles.subtitle}>共专注 {totalMinutes} 分钟</Text>
                </View>

                {/* Filter */}
                <View style={styles.filterContainer}>
                    {(['all', 'success', 'failed'] as const).map(f => (
                        <TouchableOpacity
                            key={f}
                            style={[styles.filterButton, filter === f && styles.filterButtonActive]}
                            onPress={() => setFilter(f)}
                        >
                            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
                                {f === 'all' ? '全部' : f === 'success' ? '✓ 成功' : '✗ 失败'}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Records List */}
                {filteredRecords.length === 0 ? (
                    <View style={styles.emptyState}>
                        <Text style={styles.emptyEmoji}>📜</Text>
                        <Text style={styles.emptyText}>暂无记录</Text>
                        <Text style={styles.emptySubtext}>完成专注任务后记录会显示在这里</Text>
                    </View>
                ) : (
                    Object.entries(groupedRecords).map(([dateKey, dayRecords]) => (
                        <View key={dateKey} style={styles.dateGroup}>
                            <Text style={styles.dateHeader}>
                                {new Date(dateKey).toLocaleDateString('zh-CN', {
                                    month: 'long',
                                    day: 'numeric',
                                    weekday: 'short'
                                })}
                            </Text>
                            {dayRecords.map(record => (
                                <TouchableOpacity
                                    key={record.id}
                                    style={styles.recordCard}
                                    onLongPress={() => handleDeleteRecord(record)}
                                    delayLongPress={500}
                                >
                                    <View style={styles.recordLeft}>
                                        <Text style={styles.recordEmoji}>
                                            {getTreeEmoji(record.treeType, record.status)}
                                        </Text>
                                    </View>
                                    <View style={styles.recordContent}>
                                        <Text style={styles.recordTitle}>
                                            {record.status === 'COMPLETED' ? '专注成功' : '专注失败'}
                                        </Text>
                                        <Text style={styles.recordTime}>{formatDate(record.startTime)}</Text>
                                    </View>
                                    <View style={styles.recordRight}>
                                        <Text style={[
                                            styles.recordDuration,
                                            { color: record.status === 'COMPLETED' ? '#10b981' : '#ef4444' }
                                        ]}>
                                            {record.duration}分钟
                                        </Text>
                                    </View>
                                </TouchableOpacity>
                            ))}
                        </View>
                    ))
                )}

                {/* Tip */}
                {filteredRecords.length > 0 && (
                    <View style={styles.tip}>
                        <Text style={styles.tipText}>💡 长按记录可以删除</Text>
                    </View>
                )}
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

    filterContainer: {
        flexDirection: 'row',
        marginHorizontal: 24,
        backgroundColor: 'white',
        borderRadius: 12,
        padding: 4,
        marginBottom: 20,
    },
    filterButton: {
        flex: 1,
        paddingVertical: 10,
        borderRadius: 10,
        alignItems: 'center',
    },
    filterButtonActive: { backgroundColor: '#10b981' },
    filterText: { fontSize: 13, fontWeight: '600', color: '#6b7280' },
    filterTextActive: { color: 'white' },

    emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 80 },
    emptyEmoji: { fontSize: 64, marginBottom: 16 },
    emptyText: { fontSize: 18, fontWeight: 'bold', color: '#6b7280' },
    emptySubtext: { fontSize: 13, color: '#9ca3af', marginTop: 8 },

    dateGroup: { marginBottom: 20 },
    dateHeader: {
        fontSize: 13,
        fontWeight: '600',
        color: '#6b7280',
        marginHorizontal: 24,
        marginBottom: 8,
    },

    recordCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'white',
        marginHorizontal: 24,
        marginBottom: 8,
        borderRadius: 16,
        padding: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 1,
    },
    recordLeft: { marginRight: 14 },
    recordEmoji: { fontSize: 32 },
    recordContent: { flex: 1 },
    recordTitle: { fontSize: 15, fontWeight: '600', color: '#1f2937' },
    recordTime: { fontSize: 12, color: '#9ca3af', marginTop: 2 },
    recordRight: { alignItems: 'flex-end' },
    recordDuration: { fontSize: 15, fontWeight: '700' },

    tip: { alignItems: 'center', marginTop: 20 },
    tipText: { fontSize: 12, color: '#9ca3af' },
});
