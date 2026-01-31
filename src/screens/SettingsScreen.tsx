
import React, { useState, useEffect, useCallback } from 'react';
import {
    View, Text, ScrollView, TouchableOpacity, StyleSheet,
    Switch, Alert, Vibration, Share, Linking
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../services/api';
import { UserProfile } from '../types';

export default function SettingsScreen() {
    const [user, setUser] = useState<UserProfile | null>(null);
    const [settings, setSettings] = useState({
        soundEnabled: true,
        vibrationEnabled: true,
        notifications: true,
        strictMode: false,
    });

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [])
    );

    const loadData = async () => {
        try {
            const userData = await api.fetchUser();
            setUser(userData);

            const savedSettings = await AsyncStorage.getItem('forest_focus_settings');
            if (savedSettings) {
                setSettings(JSON.parse(savedSettings));
            }
        } catch (error) {
            console.error('Failed to load settings:', error);
        }
    };

    const updateSetting = async (key: string, value: boolean) => {
        Vibration.vibrate(15);
        const newSettings = { ...settings, [key]: value };
        setSettings(newSettings);
        await AsyncStorage.setItem('forest_focus_settings', JSON.stringify(newSettings));
    };

    const handleExportData = async () => {
        Vibration.vibrate(20);
        try {
            const allData = await api.exportAllData();
            const dataStr = JSON.stringify(allData, null, 2);

            await Share.share({
                message: dataStr,
                title: '专注森林数据导出',
            });
        } catch (error) {
            Alert.alert('导出失败', '请稍后重试');
        }
    };

    const handleResetData = () => {
        Vibration.vibrate([50, 30, 50]);
        Alert.alert(
            '⚠️ 重置所有数据',
            '这将删除所有专注记录、金币、树木和成就。此操作不可恢复！',
            [
                { text: '取消', style: 'cancel' },
                {
                    text: '确认重置',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await api.resetAllData();
                            await loadData();
                            Alert.alert('已重置', '所有数据已清除');
                        } catch (error) {
                            Alert.alert('重置失败', '请稍后重试');
                        }
                    }
                }
            ]
        );
    };

    const handleRateApp = () => {
        Vibration.vibrate(15);
        Alert.alert('感谢支持！', '目前暂未上架应用商店，敬请期待！');
    };

    const handleFeedback = () => {
        Vibration.vibrate(15);
        Alert.alert('反馈建议', '如有任何建议或问题，请联系开发者。');
    };

    const handleShare = async () => {
        Vibration.vibrate(15);
        try {
            await Share.share({
                message: '🌳 专注森林 - 帮助你保持专注，种下属于自己的森林！来和我一起专注吧！',
                title: '分享专注森林'
            });
        } catch (error) {
            console.log('Share cancelled');
        }
    };

    return (
        <View style={styles.container}>
            <LinearGradient colors={['#dcfce7', '#f0fdf4']} style={StyleSheet.absoluteFillObject} />

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
            >
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.title}>设置</Text>
                    <Text style={styles.subtitle}>自定义你的专注体验</Text>
                </View>

                {/* User Info */}
                {user && (
                    <View style={styles.userCard}>
                        <View style={styles.userAvatar}>
                            <Text style={styles.userAvatarText}>{user.avatar || '🌱'}</Text>
                        </View>
                        <View style={styles.userInfo}>
                            <Text style={styles.userName}>{user.name}</Text>
                            <Text style={styles.userLevel}>Lv.{user.level} · {user.coins} 金币</Text>
                        </View>
                    </View>
                )}

                {/* General Settings */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>通用设置</Text>

                    <View style={styles.settingItem}>
                        <View style={styles.settingLeft}>
                            <Text style={styles.settingEmoji}>🔔</Text>
                            <View>
                                <Text style={styles.settingLabel}>通知提醒</Text>
                                <Text style={styles.settingDesc}>专注完成时发送通知</Text>
                            </View>
                        </View>
                        <Switch
                            value={settings.notifications}
                            onValueChange={(v) => updateSetting('notifications', v)}
                            trackColor={{ false: '#e5e7eb', true: '#a7f3d0' }}
                            thumbColor={settings.notifications ? '#10b981' : '#f4f4f5'}
                        />
                    </View>

                    <View style={styles.settingItem}>
                        <View style={styles.settingLeft}>
                            <Text style={styles.settingEmoji}>📳</Text>
                            <View>
                                <Text style={styles.settingLabel}>触感反馈</Text>
                                <Text style={styles.settingDesc}>操作时震动提示</Text>
                            </View>
                        </View>
                        <Switch
                            value={settings.vibrationEnabled}
                            onValueChange={(v) => updateSetting('vibrationEnabled', v)}
                            trackColor={{ false: '#e5e7eb', true: '#a7f3d0' }}
                            thumbColor={settings.vibrationEnabled ? '#10b981' : '#f4f4f5'}
                        />
                    </View>

                    <View style={styles.settingItem}>
                        <View style={styles.settingLeft}>
                            <Text style={styles.settingEmoji}>🔒</Text>
                            <View>
                                <Text style={styles.settingLabel}>严格模式</Text>
                                <Text style={styles.settingDesc}>离开应用立即失败</Text>
                            </View>
                        </View>
                        <Switch
                            value={settings.strictMode}
                            onValueChange={(v) => updateSetting('strictMode', v)}
                            trackColor={{ false: '#e5e7eb', true: '#fca5a5' }}
                            thumbColor={settings.strictMode ? '#ef4444' : '#f4f4f5'}
                        />
                    </View>
                </View>

                {/* Data Settings */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>数据管理</Text>

                    <TouchableOpacity style={styles.actionItem} onPress={handleExportData}>
                        <Text style={styles.settingEmoji}>📤</Text>
                        <View style={styles.actionContent}>
                            <Text style={styles.actionLabel}>导出数据</Text>
                            <Text style={styles.actionDesc}>导出所有专注记录</Text>
                        </View>
                        <Text style={styles.actionArrow}>›</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.actionItem} onPress={handleResetData}>
                        <Text style={styles.settingEmoji}>🗑️</Text>
                        <View style={styles.actionContent}>
                            <Text style={[styles.actionLabel, { color: '#ef4444' }]}>重置数据</Text>
                            <Text style={styles.actionDesc}>清除所有本地数据</Text>
                        </View>
                        <Text style={styles.actionArrow}>›</Text>
                    </TouchableOpacity>
                </View>

                {/* About */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>关于</Text>

                    <TouchableOpacity style={styles.actionItem} onPress={handleShare}>
                        <Text style={styles.settingEmoji}>🔗</Text>
                        <View style={styles.actionContent}>
                            <Text style={styles.actionLabel}>分享应用</Text>
                            <Text style={styles.actionDesc}>推荐给朋友</Text>
                        </View>
                        <Text style={styles.actionArrow}>›</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.actionItem} onPress={handleRateApp}>
                        <Text style={styles.settingEmoji}>⭐</Text>
                        <View style={styles.actionContent}>
                            <Text style={styles.actionLabel}>给个好评</Text>
                            <Text style={styles.actionDesc}>支持开发者</Text>
                        </View>
                        <Text style={styles.actionArrow}>›</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.actionItem} onPress={handleFeedback}>
                        <Text style={styles.settingEmoji}>💬</Text>
                        <View style={styles.actionContent}>
                            <Text style={styles.actionLabel}>反馈建议</Text>
                            <Text style={styles.actionDesc}>帮助我们改进</Text>
                        </View>
                        <Text style={styles.actionArrow}>›</Text>
                    </TouchableOpacity>
                </View>

                {/* Version */}
                <View style={styles.versionContainer}>
                    <Text style={styles.versionText}>专注森林 v1.0.0</Text>
                    <Text style={styles.copyrightText}>Made with 💚</Text>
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

    userCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'white',
        marginHorizontal: 24,
        borderRadius: 20,
        padding: 20,
        marginBottom: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    userAvatar: {
        width: 56,
        height: 56,
        borderRadius: 18,
        backgroundColor: '#d1fae5',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    userAvatarText: { fontSize: 28 },
    userInfo: { flex: 1 },
    userName: { fontSize: 18, fontWeight: 'bold', color: '#1f2937' },
    userLevel: { fontSize: 13, color: '#6b7280', marginTop: 4 },

    section: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 12,
        fontWeight: '600',
        color: '#6b7280',
        marginHorizontal: 24,
        marginBottom: 12,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },

    settingItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: 'white',
        marginHorizontal: 24,
        marginBottom: 2,
        padding: 16,
    },
    settingLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
    settingEmoji: { fontSize: 22, marginRight: 14 },
    settingLabel: { fontSize: 15, fontWeight: '600', color: '#1f2937' },
    settingDesc: { fontSize: 12, color: '#9ca3af', marginTop: 2 },

    actionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'white',
        marginHorizontal: 24,
        marginBottom: 2,
        padding: 16,
    },
    actionContent: { flex: 1, marginLeft: 14 },
    actionLabel: { fontSize: 15, fontWeight: '600', color: '#1f2937' },
    actionDesc: { fontSize: 12, color: '#9ca3af', marginTop: 2 },
    actionArrow: { fontSize: 20, color: '#d1d5db' },

    versionContainer: {
        alignItems: 'center',
        marginTop: 24,
        paddingBottom: 20,
    },
    versionText: { fontSize: 13, color: '#9ca3af' },
    copyrightText: { fontSize: 12, color: '#d1d5db', marginTop: 4 },
});
