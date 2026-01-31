
import React, { useState, useEffect, useCallback } from 'react';
import {
    View, Text, TouchableOpacity, StyleSheet, Modal,
    Vibration, ScrollView, Dimensions
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../services/api';
import { UserProfile } from '../types';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

// 等级配置
const LEVEL_CONFIG = [
    { level: 1, name: '初心者', exp: 0, description: '开始专注之旅' },
    { level: 2, name: '学徒', exp: 100, description: '初步养成习惯' },
    { level: 3, name: '专注者', exp: 250, description: '坚持的力量' },
    { level: 4, name: '修炼者', exp: 500, description: '解锁商店功能' },
    { level: 5, name: '专家', exp: 1000, description: '解锁更多树木' },
    { level: 6, name: '大师', exp: 2000, description: '专注大师' },
    { level: 7, name: '宗师', exp: 4000, description: '专注宗师' },
    { level: 8, name: '传奇', exp: 8000, description: '传奇专注者' },
    { level: 9, name: '神话', exp: 16000, description: '神话级专注' },
    { level: 10, name: '至尊', exp: 32000, description: '至尊专注者' },
];

// 等级特权配置
const LEVEL_PRIVILEGES: Record<number, string[]> = {
    1: ['基础专注功能'],
    2: ['基础专注功能', '查看统计数据'],
    3: ['基础专注功能', '查看统计数据', '解锁成就系统'],
    4: ['基础专注功能', '查看统计数据', '解锁成就系统', '解锁商店功能'],
    5: ['基础专注功能', '查看统计数据', '解锁成就系统', '解锁商店功能', '解锁稀有树木'],
};

interface UserProfileHeaderProps {
    onRefresh?: () => void;
}

export default function UserProfileHeader({ onRefresh }: UserProfileHeaderProps) {
    const navigation = useNavigation();
    const [user, setUser] = useState<UserProfile | null>(null);
    const [showLevelModal, setShowLevelModal] = useState(false);
    const [showCoinModal, setShowCoinModal] = useState(false);

    useFocusEffect(
        useCallback(() => {
            loadUser();
        }, [])
    );

    const loadUser = async () => {
        try {
            const data = await api.fetchUser();
            setUser(data);
        } catch (error) {
            console.error('Failed to load user:', error);
        }
    };

    if (!user) {
        return <View style={styles.container} />;
    }

    const expProgress = (user.currentExp / user.nextLevelExp) * 100;
    const currentLevelConfig = LEVEL_CONFIG[Math.min(user.level - 1, LEVEL_CONFIG.length - 1)];
    const nextLevelConfig = LEVEL_CONFIG[Math.min(user.level, LEVEL_CONFIG.length - 1)];
    const currentPrivileges = LEVEL_PRIVILEGES[Math.min(user.level, 5)] || LEVEL_PRIVILEGES[5];

    return (
        <View style={styles.container}>
            {/* Left: Level Badge + EXP */}
            <View style={styles.leftSection}>
                <TouchableOpacity
                    style={styles.levelBadge}
                    onPress={() => {
                        Vibration.vibrate(15);
                        setShowLevelModal(true);
                    }}
                >
                    <Text style={styles.levelNumber}>{user.level}</Text>
                    <View style={styles.lvLabel}>
                        <Text style={styles.lvText}>LV</Text>
                    </View>
                </TouchableOpacity>

                <View style={styles.expSection}>
                    <Text style={styles.expLabel}>经验值</Text>
                    <View style={styles.expRow}>
                        <View style={styles.expBar}>
                            <View style={[styles.expFill, { width: `${expProgress}%` }]} />
                        </View>
                        <Text style={styles.expText}>{user.currentExp}/{user.nextLevelExp}</Text>
                    </View>
                </View>
            </View>

            {/* Right: Coins + Action Buttons */}
            <View style={styles.rightSection}>
                {/* Coins */}
                <TouchableOpacity
                    style={styles.coinsButton}
                    onPress={() => {
                        Vibration.vibrate(15);
                        setShowCoinModal(true);
                    }}
                >
                    <View style={styles.coinIconWrapper}>
                        <Text style={styles.coinsIcon}>$</Text>
                    </View>
                    <Text style={styles.coinsValue}>{user.coins}</Text>
                </TouchableOpacity>

                {/* History Button */}
                <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => {
                        Vibration.vibrate(15);
                        (navigation as any).navigate('History');
                    }}
                >
                    <Ionicons name="time-outline" size={16} color="#10b981" />
                </TouchableOpacity>

                {/* Settings Button */}
                <TouchableOpacity
                    style={[styles.actionBtn, styles.settingsBtn]}
                    onPress={() => {
                        Vibration.vibrate(15);
                        (navigation as any).navigate('Settings');
                    }}
                >
                    <Ionicons name="settings-outline" size={16} color="#6b7280" />
                </TouchableOpacity>
            </View>

            {/* Level Detail Modal */}
            <Modal
                visible={showLevelModal}
                transparent
                animationType="slide"
                onRequestClose={() => setShowLevelModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.levelModalContent}>
                        {/* Header with level badge */}
                        <View style={styles.levelModalHeader}>
                            <View style={styles.levelModalBadge}>
                                <Text style={styles.levelModalNumber}>{user.level}</Text>
                            </View>
                            <Text style={styles.levelModalTitle}>{currentLevelConfig.name}</Text>
                            <Text style={styles.levelModalSubtitle}>{currentLevelConfig.description}</Text>
                        </View>

                        <ScrollView style={styles.levelModalBody} showsVerticalScrollIndicator={false}>
                            {/* Current Privileges */}
                            <View style={styles.sectionCard}>
                                <Text style={styles.sectionTitle}>🎁 当前特权</Text>
                                {currentPrivileges.map((privilege, index) => (
                                    <View key={index} style={styles.privilegeItem}>
                                        <Ionicons name="checkmark" size={16} color="#10b981" />
                                        <Text style={styles.privilegeText}>{privilege}</Text>
                                    </View>
                                ))}
                            </View>

                            {/* Progress to next level */}
                            <View style={styles.progressCard}>
                                <View style={styles.progressHeader}>
                                    <Text style={styles.progressTitle}>升级到 Lv.{user.level + 1}</Text>
                                    <Text style={styles.progressValue}>{user.currentExp}/{user.nextLevelExp}</Text>
                                </View>
                                <View style={styles.progressBarLarge}>
                                    <View style={[styles.progressFillLarge, { width: `${expProgress}%` }]} />
                                </View>
                                <Text style={styles.progressHint}>下一级解锁: {nextLevelConfig.description}</Text>
                            </View>

                            {/* Level List */}
                            <View style={styles.sectionCard}>
                                <Text style={styles.sectionTitle}>🎖️ 等级一览</Text>
                                {LEVEL_CONFIG.slice(0, 6).map((config) => {
                                    const isUnlocked = user.level >= config.level;
                                    const isCurrent = user.level === config.level;
                                    return (
                                        <View
                                            key={config.level}
                                            style={[
                                                styles.levelListItem,
                                                isCurrent && styles.levelListItemCurrent
                                            ]}
                                        >
                                            <View style={[
                                                styles.levelListBadge,
                                                isUnlocked ? styles.levelListBadgeUnlocked : styles.levelListBadgeLocked
                                            ]}>
                                                <Text style={[
                                                    styles.levelListBadgeText,
                                                    isUnlocked && styles.levelListBadgeTextUnlocked
                                                ]}>{config.level}</Text>
                                            </View>
                                            <View style={styles.levelListInfo}>
                                                <Text style={[
                                                    styles.levelListName,
                                                    !isUnlocked && styles.levelListNameLocked
                                                ]}>{config.name}</Text>
                                                <Text style={styles.levelListExp}>{config.exp} exp</Text>
                                            </View>
                                            {isUnlocked && (
                                                isCurrent ? (
                                                    <View style={styles.currentBadge}>
                                                        <Text style={styles.currentBadgeText}>当前</Text>
                                                    </View>
                                                ) : (
                                                    <Ionicons name="checkmark" size={20} color="#10b981" />
                                                )
                                            )}
                                        </View>
                                    );
                                })}
                            </View>
                        </ScrollView>

                        {/* Close Button */}
                        <TouchableOpacity
                            style={styles.closeButtonGreen}
                            onPress={() => setShowLevelModal(false)}
                        >
                            <Text style={styles.closeButtonGreenText}>关闭</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* Coin Detail Modal */}
            <Modal
                visible={showCoinModal}
                transparent
                animationType="slide"
                onRequestClose={() => setShowCoinModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.coinModalContent}>
                        {/* Header */}
                        <Text style={styles.coinModalTitle}>🪙 金币详情</Text>

                        {/* Coins Display */}
                        <View style={styles.coinDisplay}>
                            <Text style={styles.coinDisplayValue}>{user.coins}</Text>
                            <Text style={styles.coinDisplayLabel}>当前金币</Text>
                        </View>

                        {/* Earn Methods */}
                        <View style={styles.coinSection}>
                            <Text style={styles.coinSectionTitle}>💰 获取方式</Text>
                            <View style={styles.coinMethodItem}>
                                <Text style={styles.coinMethodIcon}>⏱️</Text>
                                <Text style={styles.coinMethodName}>专注时长</Text>
                                <Text style={styles.coinMethodValue}>+2/分钟</Text>
                            </View>
                            <View style={styles.coinMethodItem}>
                                <Text style={styles.coinMethodIcon}>✅</Text>
                                <Text style={styles.coinMethodName}>完成奖励</Text>
                                <Text style={styles.coinMethodValue}>+50</Text>
                            </View>
                            <View style={styles.coinMethodItem}>
                                <Text style={styles.coinMethodIcon}>📅</Text>
                                <Text style={styles.coinMethodName}>每日签到</Text>
                                <Text style={styles.coinMethodValue}>+20</Text>
                            </View>
                        </View>

                        {/* Spend Methods */}
                        <View style={styles.coinSection}>
                            <Text style={styles.coinSectionTitle}>🛒 消耗方式</Text>
                            <View style={styles.coinMethodItem}>
                                <Text style={styles.coinMethodIcon}>🌳</Text>
                                <Text style={styles.coinMethodName}>购买树木</Text>
                                <Text style={styles.coinMethodValueSpend}>150~800</Text>
                            </View>
                        </View>

                        {/* Close Button */}
                        <TouchableOpacity
                            style={styles.closeButtonGold}
                            onPress={() => setShowCoinModal(false)}
                        >
                            <Text style={styles.closeButtonGoldText}>关闭</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        paddingTop: 48,
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
    },
    leftSection: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    levelBadge: {
        width: 42,
        height: 42,
        borderRadius: 14,
        backgroundColor: '#10b981',
        justifyContent: 'center',
        alignItems: 'center',
        position: 'relative',
    },
    levelNumber: {
        fontSize: 18,
        fontWeight: '900',
        color: 'white',
    },
    lvLabel: {
        position: 'absolute',
        bottom: -4,
        backgroundColor: '#064e3b',
        paddingHorizontal: 5,
        paddingVertical: 1,
        borderRadius: 6,
    },
    lvText: {
        fontSize: 8,
        fontWeight: 'bold',
        color: 'white',
    },
    expSection: {
        gap: 4,
    },
    expLabel: {
        fontSize: 10,
        fontWeight: '600',
        color: '#6b7280',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    expRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    expBar: {
        width: 60,
        height: 8,
        backgroundColor: '#d1fae5',
        borderRadius: 4,
        overflow: 'hidden',
    },
    expFill: {
        height: '100%',
        backgroundColor: '#10b981',
        borderRadius: 4,
    },
    expText: {
        fontSize: 10,
        fontWeight: 'bold',
        color: '#10b981',
    },
    rightSection: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    coinsButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    coinIconWrapper: {
        width: 26,
        height: 26,
        borderRadius: 13,
        backgroundColor: '#fbbf24',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#f59e0b',
        shadowColor: '#f59e0b',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.3,
        shadowRadius: 2,
        elevation: 2,
    },
    coinsIcon: {
        fontSize: 14,
        fontWeight: '900',
        color: '#ffffff',
    },
    coinsValue: {
        fontSize: 15,
        fontWeight: '900',
        color: '#1f2937',
    },
    actionBtn: {
        width: 32,
        height: 32,
        borderRadius: 10,
        backgroundColor: '#d1fae5',
        justifyContent: 'center',
        alignItems: 'center',
    },
    settingsBtn: {
        backgroundColor: '#f3f4f6',
    },

    // Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },

    // Level Modal
    levelModalContent: {
        backgroundColor: 'white',
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        maxHeight: SCREEN_HEIGHT * 0.85,
    },
    levelModalHeader: {
        backgroundColor: '#d1fae5',
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        alignItems: 'center',
        paddingVertical: 24,
        paddingHorizontal: 24,
    },
    levelModalBadge: {
        width: 80,
        height: 80,
        borderRadius: 24,
        backgroundColor: '#10b981',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
        shadowColor: '#10b981',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    levelModalNumber: {
        fontSize: 36,
        fontWeight: '900',
        color: 'white',
    },
    levelModalTitle: {
        fontSize: 22,
        fontWeight: '900',
        color: '#064e3b',
    },
    levelModalSubtitle: {
        fontSize: 14,
        color: '#059669',
        marginTop: 4,
    },
    levelModalBody: {
        paddingHorizontal: 20,
        paddingTop: 20,
        maxHeight: SCREEN_HEIGHT * 0.5,
    },
    sectionCard: {
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#064e3b',
        marginBottom: 12,
    },
    privilegeItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 8,
    },
    privilegeText: {
        fontSize: 14,
        color: '#374151',
    },
    progressCard: {
        backgroundColor: '#f0fdf4',
        borderRadius: 16,
        padding: 16,
        marginBottom: 20,
    },
    progressHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    progressTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#374151',
    },
    progressValue: {
        fontSize: 14,
        fontWeight: '700',
        color: '#10b981',
    },
    progressBarLarge: {
        height: 10,
        backgroundColor: '#d1fae5',
        borderRadius: 5,
        overflow: 'hidden',
        marginBottom: 8,
    },
    progressFillLarge: {
        height: '100%',
        backgroundColor: '#10b981',
        borderRadius: 5,
    },
    progressHint: {
        fontSize: 12,
        color: '#059669',
    },
    levelListItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#f3f4f6',
    },
    levelListItemCurrent: {
        backgroundColor: '#f0fdf4',
        marginHorizontal: -12,
        paddingHorizontal: 12,
        borderRadius: 12,
        borderBottomWidth: 0,
    },
    levelListBadge: {
        width: 36,
        height: 36,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    levelListBadgeUnlocked: {
        backgroundColor: '#10b981',
    },
    levelListBadgeLocked: {
        backgroundColor: '#e5e7eb',
    },
    levelListBadgeText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#9ca3af',
    },
    levelListBadgeTextUnlocked: {
        color: 'white',
    },
    levelListInfo: {
        flex: 1,
    },
    levelListName: {
        fontSize: 15,
        fontWeight: '700',
        color: '#1f2937',
    },
    levelListNameLocked: {
        color: '#9ca3af',
    },
    levelListExp: {
        fontSize: 12,
        color: '#6b7280',
        marginTop: 2,
    },
    currentBadge: {
        backgroundColor: '#10b981',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
    },
    currentBadgeText: {
        fontSize: 11,
        fontWeight: '700',
        color: 'white',
    },
    closeButtonGreen: {
        backgroundColor: '#10b981',
        marginHorizontal: 20,
        marginVertical: 20,
        paddingVertical: 16,
        borderRadius: 16,
        alignItems: 'center',
    },
    closeButtonGreenText: {
        fontSize: 16,
        fontWeight: '700',
        color: 'white',
    },

    // Coin Modal
    coinModalContent: {
        backgroundColor: 'white',
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        padding: 24,
    },
    coinModalTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: '#d97706',
        marginBottom: 20,
    },
    coinDisplay: {
        backgroundColor: '#fef3c7',
        borderRadius: 20,
        paddingVertical: 24,
        alignItems: 'center',
        marginBottom: 24,
    },
    coinDisplayValue: {
        fontSize: 48,
        fontWeight: '900',
        color: '#d97706',
    },
    coinDisplayLabel: {
        fontSize: 14,
        color: '#b45309',
        marginTop: 4,
    },
    coinSection: {
        marginBottom: 20,
    },
    coinSectionTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: '#d97706',
        marginBottom: 12,
    },
    coinMethodItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fffbeb',
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderRadius: 14,
        marginBottom: 8,
    },
    coinMethodIcon: {
        fontSize: 20,
        marginRight: 12,
    },
    coinMethodName: {
        flex: 1,
        fontSize: 15,
        fontWeight: '600',
        color: '#374151',
    },
    coinMethodValue: {
        fontSize: 15,
        fontWeight: '700',
        color: '#d97706',
    },
    coinMethodValueSpend: {
        fontSize: 15,
        fontWeight: '700',
        color: '#b45309',
    },
    closeButtonGold: {
        backgroundColor: '#f59e0b',
        paddingVertical: 16,
        borderRadius: 16,
        alignItems: 'center',
        marginTop: 8,
    },
    closeButtonGoldText: {
        fontSize: 16,
        fontWeight: '700',
        color: 'white',
    },
});
