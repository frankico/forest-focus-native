
import React, { useState, useEffect, useCallback } from 'react';
import {
    View, Text, ScrollView, TouchableOpacity,
    StyleSheet, Alert, RefreshControl, Vibration
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { api } from '../services/api';
import { TreeType, UserProfile } from '../types';
import UserProfileHeader from '../components/UserProfileHeader';

export default function ShopView() {
    const [trees, setTrees] = useState<TreeType[]>([]);
    const [user, setUser] = useState<UserProfile | null>(null);
    const [refreshing, setRefreshing] = useState(false);
    const [selectedTreeId, setSelectedTreeId] = useState<string>('default');
    const [buyingId, setBuyingId] = useState<string | null>(null);
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    const loadData = useCallback(async () => {
        try {
            const [treesData, userData] = await Promise.all([
                api.fetchTreeTypes(),
                api.fetchUser()
            ]);
            setTrees(treesData);
            setUser(userData);

            // 找到已拥有的第一棵树作为默认选中
            const ownedTree = treesData.find(t => t.owned);
            if (ownedTree) {
                setSelectedTreeId(ownedTree.id);
            }
        } catch (error) {
            console.error('Failed to load shop data:', error);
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

    const handleBuyTree = async (tree: TreeType) => {
        if (!user || buyingId) return;

        if (tree.owned) {
            // 已拥有，选择使用
            Vibration.vibrate(20);
            setSelectedTreeId(tree.id);
            setMessage({ type: 'success', text: `已选择 ${tree.name} 为种植树木！` });
            setTimeout(() => setMessage(null), 2000);
            return;
        }

        if (user.coins < tree.cost) {
            Vibration.vibrate([50, 30, 50]);
            Alert.alert('金币不足', `购买${tree.name}需要 ${tree.cost} 🪙，你当前有 ${user.coins} 🪙`);
            return;
        }

        Alert.alert(
            '购买树木',
            `确定用 ${tree.cost} 🪙 购买 ${tree.emoji} ${tree.name}？`,
            [
                { text: '取消', style: 'cancel' },
                {
                    text: '购买',
                    onPress: async () => {
                        setBuyingId(tree.id);
                        setMessage(null);
                        try {
                            const result = await api.buyTree(tree.id);
                            if (result.success) {
                                Vibration.vibrate([50, 50, 100]);
                                setMessage({ type: 'success', text: `成功解锁 ${tree.name}！` });
                                await loadData();
                            } else {
                                setMessage({ type: 'error', text: '购买失败，请稍后重试' });
                            }
                        } catch (error) {
                            setMessage({ type: 'error', text: '购买过程中出现问题' });
                        } finally {
                            setBuyingId(null);
                            setTimeout(() => setMessage(null), 3000);
                        }
                    }
                }
            ]
        );
    };

    const handleSelectTree = (tree: TreeType) => {
        if (!tree.owned) return;
        Vibration.vibrate(20);
        setSelectedTreeId(tree.id);
        setMessage({ type: 'success', text: `已选择 ${tree.name}` });
        setTimeout(() => setMessage(null), 2000);
    };

    const getRarityColor = (rarity: string) => {
        switch (rarity) {
            case 'common': return { bg: '#6b7280', text: '普通' };
            case 'uncommon': return { bg: '#22c55e', text: '非凡' };
            case 'rare': return { bg: '#3b82f6', text: '稀有' };
            case 'legendary': return { bg: '#f59e0b', text: '传说' };
            default: return { bg: '#6b7280', text: '普通' };
        }
    };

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
                    <View style={styles.headerRow}>
                        <View>
                            <Text style={styles.title}>树木商店</Text>
                            <Text style={styles.subtitle}>用金币解锁更多树木种类</Text>
                        </View>

                    </View>
                </View>

                {/* 消息提示 */}
                {message && (
                    <View style={[
                        styles.messageBar,
                        message.type === 'success' ? styles.messageSuccess : styles.messageError
                    ]}>
                        <Text style={[
                            styles.messageText,
                            message.type === 'success' ? styles.messageTextSuccess : styles.messageTextError
                        ]}>
                            {message.text}
                        </Text>
                    </View>
                )}

                {/* Tree Grid */}
                <View style={styles.treeGrid}>
                    {trees.map((tree) => {
                        const isSelected = selectedTreeId === tree.id;
                        const rarity = getRarityColor(tree.rarity);
                        const canAfford = user ? user.coins >= tree.cost : false;

                        return (
                            <TouchableOpacity
                                key={tree.id}
                                style={[
                                    styles.treeCard,
                                    isSelected && styles.treeCardSelected,
                                    tree.owned && styles.treeCardOwned,
                                    !tree.owned && !canAfford && styles.treeCardLocked,
                                ]}
                                onPress={() => tree.owned ? handleSelectTree(tree) : handleBuyTree(tree)}
                                activeOpacity={0.8}
                            >
                                {/* 选中标记 */}
                                {isSelected && tree.owned && (
                                    <View style={styles.selectedBadge}>
                                        <Text style={styles.selectedCheck}>✓</Text>
                                    </View>
                                )}

                                {/* Rarity Badge */}
                                <View style={[styles.rarityBadge, { backgroundColor: rarity.bg }]}>
                                    <Text style={styles.rarityText}>{rarity.text}</Text>
                                </View>

                                {/* Tree Emoji */}
                                <Text style={[styles.treeEmoji, !tree.owned && styles.treeEmojiLocked]}>
                                    {tree.emoji}
                                </Text>

                                {/* Tree Name */}
                                <Text style={styles.treeName}>{tree.name}</Text>

                                {/* Growth Info */}
                                <Text style={styles.growthInfo}>{tree.growthMinutes}分钟成长</Text>

                                {/* Description */}
                                <Text style={styles.treeDescription} numberOfLines={2}>
                                    {tree.description}
                                </Text>

                                {/* Price / Owned Badge */}
                                {tree.owned ? (
                                    <TouchableOpacity
                                        style={[
                                            styles.actionButton,
                                            isSelected ? styles.actionButtonSelected : styles.actionButtonOwned
                                        ]}
                                        onPress={() => handleSelectTree(tree)}
                                    >
                                        <Text style={[
                                            styles.actionButtonText,
                                            isSelected ? styles.actionButtonTextSelected : styles.actionButtonTextOwned
                                        ]}>
                                            {isSelected ? '已选择' : '使用'}
                                        </Text>
                                    </TouchableOpacity>
                                ) : (
                                    <TouchableOpacity
                                        style={[
                                            styles.actionButton,
                                            canAfford ? styles.actionButtonBuy : styles.actionButtonDisabled
                                        ]}
                                        onPress={() => handleBuyTree(tree)}
                                        disabled={buyingId === tree.id}
                                    >
                                        {buyingId === tree.id ? (
                                            <Text style={styles.actionButtonText}>购买中...</Text>
                                        ) : (
                                            <View style={styles.priceRow}>
                                                <View style={styles.coinIconWrapperTiny}>
                                                    <Text style={styles.coinsIconTiny}>$</Text>
                                                </View>
                                                <Text style={[
                                                    styles.priceText,
                                                    !canAfford && styles.priceTextDisabled
                                                ]}>
                                                    {tree.cost}
                                                </Text>
                                            </View>
                                        )}
                                    </TouchableOpacity>
                                )}

                                {/* Growth Stages Preview */}
                                <View style={styles.stagesPreview}>
                                    {tree.stages.map((stage, index) => (
                                        <Text key={index} style={styles.stageEmoji}>{stage}</Text>
                                    ))}
                                </View>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                {/* Tip */}
                <View style={styles.tipContainer}>
                    <Text style={styles.tipEmoji}>💡</Text>
                    <Text style={styles.tipText}>完成专注任务获得金币，解锁更多树木！点击已拥有的树木可选择使用。</Text>
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    scrollView: { flex: 1 },
    scrollContent: { paddingTop: 16, paddingBottom: 100 },
    header: { paddingHorizontal: 24, marginBottom: 20 },
    headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    title: { fontSize: 26, fontWeight: '900', color: '#064e3b' },
    subtitle: { fontSize: 13, color: '#6ee7b7', marginTop: 4 },


    messageBar: {
        marginHorizontal: 24,
        padding: 14,
        borderRadius: 16,
        marginBottom: 16,
    },
    messageSuccess: { backgroundColor: '#d1fae5' },
    messageError: { backgroundColor: '#fee2e2' },
    messageText: { fontSize: 14, fontWeight: '600', textAlign: 'center' },
    messageTextSuccess: { color: '#065f46' },
    messageTextError: { color: '#b91c1c' },

    treeGrid: { paddingHorizontal: 16, flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    treeCard: {
        width: '47%',
        backgroundColor: 'white',
        borderRadius: 24,
        padding: 16,
        alignItems: 'center',
        borderWidth: 2,
        borderColor: 'transparent',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        elevation: 4,
    },
    treeCardOwned: { backgroundColor: '#f0fdf4' },
    treeCardSelected: {
        borderColor: '#10b981',
        shadowColor: '#10b981',
        shadowOpacity: 0.2,
    },
    treeCardLocked: { opacity: 0.7 },

    selectedBadge: {
        position: 'absolute',
        top: -8,
        right: -8,
        backgroundColor: '#10b981',
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#10b981',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.4,
        shadowRadius: 4,
        elevation: 4,
    },
    selectedCheck: { color: 'white', fontSize: 16, fontWeight: 'bold' },

    rarityBadge: {
        position: 'absolute',
        top: 12,
        left: 12,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    rarityText: { color: 'white', fontSize: 9, fontWeight: '800' },

    treeEmoji: { fontSize: 52, marginVertical: 12 },
    treeEmojiLocked: { opacity: 0.5 },
    treeName: { fontSize: 15, fontWeight: '800', color: '#1f2937' },
    growthInfo: { fontSize: 10, color: '#6b7280', marginTop: 2, fontWeight: '500' },
    treeDescription: {
        fontSize: 11,
        color: '#9ca3af',
        textAlign: 'center',
        marginTop: 8,
        minHeight: 30,
        lineHeight: 15,
    },

    actionButton: {
        marginTop: 12,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 14,
        minWidth: 80,
        alignItems: 'center',
    },
    actionButtonOwned: { backgroundColor: '#d1fae5' },
    actionButtonSelected: { backgroundColor: '#10b981' },
    actionButtonBuy: { backgroundColor: '#fef3c7' },
    actionButtonDisabled: { backgroundColor: '#f3f4f6' },
    actionButtonText: { fontSize: 13, fontWeight: '700' },
    actionButtonTextOwned: { color: '#059669' },
    actionButtonTextSelected: { color: 'white' },
    priceRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    coinIconWrapperTiny: {
        width: 18,
        height: 18,
        borderRadius: 9,
        backgroundColor: '#fbbf24',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: '#f59e0b',
    },
    coinsIconTiny: {
        fontSize: 10,
        fontWeight: '900',
        color: '#ffffff',
    },
    priceText: { fontSize: 14, fontWeight: '800', color: '#d97706' },
    priceTextDisabled: { color: '#9ca3af' },

    stagesPreview: {
        flexDirection: 'row',
        marginTop: 12,
        gap: 4,
    },
    stageEmoji: { fontSize: 14 },

    tipContainer: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginHorizontal: 24,
        marginTop: 24,
        backgroundColor: 'rgba(255,255,255,0.8)',
        padding: 16,
        borderRadius: 16,
    },
    tipEmoji: { fontSize: 20, marginRight: 12 },
    tipText: { flex: 1, fontSize: 13, color: '#6b7280', lineHeight: 20 },
});
