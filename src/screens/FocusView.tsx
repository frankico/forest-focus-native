
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
    View, Text, TouchableOpacity, Alert, Vibration, StyleSheet,
    Animated, Modal, TextInput, ScrollView, Dimensions,
    PanResponder, GestureResponderEvent
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { AppState } from 'react-native';
import { useNavigation, useFocusEffect, useRoute } from '@react-navigation/native';
import Svg, { Circle, G } from 'react-native-svg';
import { api, DEFAULT_TREE_TYPES } from '../services/api';
import { UserProfile, TreeType } from '../types';
import AmbientSoundBar from '../components/AmbientSoundBar';
import UserProfileHeader from '../components/UserProfileHeader';

const TimerStatus = {
    IDLE: 'IDLE',
    RUNNING: 'RUNNING',
    COMPLETED: 'COMPLETED',
    FAILED: 'FAILED'
};

const ENCOURAGE_MESSAGES = [
    '阳光正好，努力生长',
    '坚持住，你的树苗在成长',
    '专注的力量，无可阻挡',
    '每一秒都是成长',
    '安静下来，沉浸其中',
];

const LEVEL_PRIVILEGES = [
    { level: 1, name: '初心者', description: '开启专注之旅', unlocks: ['基础计时功能'] },
    { level: 2, name: '学徒', description: '迈出第一步', unlocks: ['解锁统计图表'] },
    { level: 3, name: '专注者', description: '坚持的力量', unlocks: ['解锁成就系统'] },
    { level: 4, name: '守护者', description: '森林的守护', unlocks: ['解锁商店功能'] },
    { level: 5, name: '大师', description: '专注大师', unlocks: ['解锁稀有树木'] },
];

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const TIMER_SIZE = Math.min(SCREEN_WIDTH * 0.72, 260);
const TIMER_RADIUS = TIMER_SIZE / 2 - 16;
const TIMER_CENTER = TIMER_SIZE / 2;

export default function FocusView() {
    const navigation = useNavigation();
    const route = useRoute();
    const [user, setUser] = useState<UserProfile | null>(null);
    const [selectedMinutes, setSelectedMinutes] = useState(25);
    const [secondsLeft, setSecondsLeft] = useState(25 * 60);
    const [status, setStatus] = useState(TimerStatus.IDLE);
    const [isInBackground, setIsInBackground] = useState(false);
    const [warningCountdown, setWarningCountdown] = useState<number | null>(null);
    const [selectedTreeType, setSelectedTreeType] = useState<TreeType>(DEFAULT_TREE_TYPES[0]);
    const [ownedTrees, setOwnedTrees] = useState<TreeType[]>([]);
    const [showCustomDuration, setShowCustomDuration] = useState(false);
    const [customDuration, setCustomDuration] = useState('');
    const [showTreePicker, setShowTreePicker] = useState(false);
    const [showGrowthInfo, setShowGrowthInfo] = useState(false);
    const [showLevelPanel, setShowLevelPanel] = useState(false);
    const [showCoinDetail, setShowCoinDetail] = useState(false);
    const [dragMinutes, setDragMinutes] = useState(25);
    const [encourageMessage] = useState(
        ENCOURAGE_MESSAGES[Math.floor(Math.random() * ENCOURAGE_MESSAGES.length)]
    );

    // Timer layout for drag calculations
    const [timerLayout, setTimerLayout] = useState({ x: 0, y: 0, width: TIMER_SIZE, height: TIMER_SIZE });

    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const backgroundStartRef = useRef<number | null>(null);
    const backgroundTimerRef = useRef<NodeJS.Timeout | null>(null);
    const countdownRef = useRef<NodeJS.Timeout | null>(null);
    const pulseAnim = useRef(new Animated.Value(1)).current;

    // Convert angle to minutes (0-360 degrees → 5-180 minutes)
    const angleToMinutes = (angle: number): number => {
        let normalizedAngle = ((angle % 360) + 360) % 360;
        const minutes = 5 + (normalizedAngle / 360) * 175; // 5 to 180
        return Math.round(minutes / 5) * 5;
    };

    // Convert minutes to angle
    const minutesToAngle = (minutes: number): number => {
        return ((minutes - 5) / 175) * 360;
    };

    // Calculate angle from touch position relative to timer center
    const getAngleFromPosition = (pageX: number, pageY: number): number => {
        const centerX = timerLayout.x + timerLayout.width / 2;
        const centerY = timerLayout.y + timerLayout.height / 2;

        const dx = pageX - centerX;
        const dy = pageY - centerY;

        let angle = Math.atan2(dx, -dy) * (180 / Math.PI);
        if (angle < 0) angle += 360;
        return angle;
    };

    // PanResponder for draggable timer
    const panResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: () => true,
            onPanResponderGrant: (evt) => {
                if (status !== TimerStatus.IDLE) return;
                Vibration.vibrate(15);
                const angle = getAngleFromPosition(evt.nativeEvent.pageX, evt.nativeEvent.pageY);
                const mins = angleToMinutes(angle);
                setDragMinutes(mins);
                setSelectedMinutes(mins);
                setSecondsLeft(mins * 60);
            },
            onPanResponderMove: (evt) => {
                if (status !== TimerStatus.IDLE) return;
                const angle = getAngleFromPosition(evt.nativeEvent.pageX, evt.nativeEvent.pageY);
                const newMins = angleToMinutes(angle);
                if (newMins !== dragMinutes) {
                    setDragMinutes(newMins);
                    setSelectedMinutes(newMins);
                    setSecondsLeft(newMins * 60);
                    Vibration.vibrate(8);
                }
            },
            onPanResponderRelease: () => {
                Vibration.vibrate(20);
            },
        })
    ).current;

    // Load user data
    const loadUserData = useCallback(async () => {
        try {
            const userData = await api.fetchUser();
            setUser(userData);

            const trees = await api.fetchTreeTypes();
            const owned = trees.filter(t => t.owned);
            setOwnedTrees(owned);
            if (owned.length > 0) {
                setSelectedTreeType(owned[0]);
            }
        } catch (error) {
            console.error('Failed to load user data:', error);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadUserData();
        }, [loadUserData])
    );

    // Handle auto-start from Tasks
    useEffect(() => {
        // @ts-ignore
        const { duration, taskId, taskText } = route.params || {};

        if (duration && status === TimerStatus.IDLE) {
            // Update time
            setSelectedMinutes(duration);
            setDragMinutes(duration);
            setSecondsLeft(duration * 60);

            // Auto start
            setStatus(TimerStatus.RUNNING);
            Vibration.vibrate(500);

            // Clear params to avoid re-triggering
            // @ts-ignore
            navigation.setParams({
                duration: undefined,
                taskId: undefined,
                taskText: undefined
            });
        }
    }, [route.params, status]);

    // Screen keep awake & timer logic
    useEffect(() => {
        if (status === TimerStatus.RUNNING) {
            activateKeepAwakeAsync();
            timerRef.current = setInterval(() => {
                setSecondsLeft(prev => {
                    if (prev <= 1) {
                        handleComplete();
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);

            Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, { toValue: 1.03, duration: 1500, useNativeDriver: true }),
                    Animated.timing(pulseAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
                ])
            ).start();
        } else {
            deactivateKeepAwake();
            if (timerRef.current) clearInterval(timerRef.current);
            pulseAnim.setValue(1);
        }
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
            deactivateKeepAwake();
        };
    }, [status]);

    // Background detection (anti-cheat)
    useEffect(() => {
        if (status !== TimerStatus.RUNNING) return;

        const subscription = AppState.addEventListener('change', (nextAppState) => {
            if (nextAppState.match(/inactive|background/)) {
                setIsInBackground(true);
                backgroundStartRef.current = Date.now();
                setWarningCountdown(10);

                countdownRef.current = setInterval(() => {
                    if (backgroundStartRef.current) {
                        const elapsed = Date.now() - backgroundStartRef.current;
                        const remaining = Math.max(0, Math.ceil((10000 - elapsed) / 1000));
                        setWarningCountdown(remaining);
                    }
                }, 1000);

                backgroundTimerRef.current = setTimeout(() => {
                    handleGiveUp();
                    Alert.alert("专注失败", "你离开了应用太久，树木枯萎了 🍂");
                    clearTimers();
                }, 10000);
            } else if (nextAppState === 'active') {
                setIsInBackground(false);
                clearTimers();
            }
        });

        return () => {
            subscription.remove();
            clearTimers();
        };
    }, [status]);

    const clearTimers = () => {
        if (backgroundTimerRef.current) clearTimeout(backgroundTimerRef.current);
        if (countdownRef.current) clearInterval(countdownRef.current);
        setWarningCountdown(null);
        backgroundStartRef.current = null;
    };

    const resetTimer = () => {
        setSecondsLeft(selectedMinutes * 60);
        setStatus(TimerStatus.IDLE);
    };

    const handleStart = () => {
        setSecondsLeft(selectedMinutes * 60);
        setStatus(TimerStatus.RUNNING);
        Vibration.vibrate(500);
    };

    const handleGiveUp = async () => {
        if (timerRef.current) clearInterval(timerRef.current);
        setStatus(TimerStatus.FAILED);
        Vibration.vibrate([100, 500, 100]);

        try {
            await api.createFocusRecord(selectedMinutes, 'FAILED', selectedTreeType.id);
        } catch (error) {
            console.error('Failed to save record:', error);
        }

        setTimeout(resetTimer, 2000);
    };

    const handleComplete = async () => {
        if (timerRef.current) clearInterval(timerRef.current);
        setStatus(TimerStatus.COMPLETED);
        Vibration.vibrate([100, 200, 100, 200]);

        try {
            const result = await api.createFocusRecord(selectedMinutes, 'COMPLETED', selectedTreeType.id);
            Alert.alert(
                "专注成功！🎉",
                `你种下了一棵${selectedTreeType.name}！\n\n` +
                `🪙 获得 ${result.rewards.coins} 金币\n` +
                `⭐ 获得 ${result.rewards.exp} 经验值`,
                [{ text: '太棒了！', onPress: resetTimer }]
            );
            setUser(result.user);
        } catch (error) {
            Alert.alert("专注成功！", "你种下了一棵树 🌳",
                [{ text: '好的', onPress: resetTimer }]
            );
        }
    };

    const handleSelectDuration = (mins: number) => {
        setSelectedMinutes(mins);
        setSecondsLeft(mins * 60);
        setDragMinutes(mins);
        Vibration.vibrate(20);
    };

    const handleCustomDurationConfirm = () => {
        const mins = parseInt(customDuration);
        if (mins >= 5 && mins <= 180) {
            handleSelectDuration(mins);
            setShowCustomDuration(false);
            setCustomDuration('');
        } else {
            Alert.alert('无效时长', '请输入5-180分钟之间的数字');
        }
    };

    // Timer progress
    const runningProgress = status === TimerStatus.RUNNING
        ? 1 - (secondsLeft / (selectedMinutes * 60))
        : 0;

    const displayMinutes = Math.floor(secondsLeft / 60);
    const displaySeconds = secondsLeft % 60;
    const displayTime = `${displayMinutes.toString().padStart(2, '0')}:${displaySeconds.toString().padStart(2, '0')}`;

    // Handle position
    const handleAngle = minutesToAngle(selectedMinutes);
    const handleAngleRad = (handleAngle - 90) * (Math.PI / 180);
    const handleX = TIMER_CENTER + TIMER_RADIUS * Math.cos(handleAngleRad);
    const handleY = TIMER_CENTER + TIMER_RADIUS * Math.sin(handleAngleRad);

    // Get current tree stage
    const getCurrentTreeStage = () => {
        if (status === TimerStatus.FAILED) return '🥀';
        if (status !== TimerStatus.RUNNING) return selectedTreeType.stages[0];
        const stageIndex = Math.min(
            Math.floor(runningProgress * selectedTreeType.stages.length),
            selectedTreeType.stages.length - 1
        );
        return selectedTreeType.stages[stageIndex];
    };

    const expProgress = user ? (user.currentExp / user.nextLevelExp) * 100 : 0;
    const currentPrivilege = user ? LEVEL_PRIVILEGES[Math.min(user.level - 1, LEVEL_PRIVILEGES.length - 1)] : LEVEL_PRIVILEGES[0];

    // Measure timer layout
    const onTimerLayout = (event: any) => {
        event.target.measureInWindow((x: number, y: number, width: number, height: number) => {
            setTimerLayout({ x, y, width, height });
        });
    };

    return (
        <View style={styles.container}>
            <LinearGradient colors={['#dcfce7', '#f0fdf4']} style={StyleSheet.absoluteFillObject} />

            {/* Warning Overlay */}
            {isInBackground && (
                <View style={styles.warningOverlay}>
                    <Text style={styles.warningIcon}>⚠️</Text>
                    <Text style={styles.warningTitle}>请返回应用！</Text>
                    <Text style={styles.warningCountdown}>{warningCountdown}</Text>
                    <Text style={styles.warningSubtitle}>树木即将枯萎...</Text>
                </View>
            )}

            {/* User Profile Header - fixed at top */}
            <UserProfileHeader />

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.title}>
                        {status === TimerStatus.RUNNING ? "保持专注" :
                            status === TimerStatus.FAILED ? "任务失败" :
                                status === TimerStatus.COMPLETED ? "专注成功" : "开始专注"}
                    </Text>
                    <Text style={styles.subtitle}>
                        {status === TimerStatus.RUNNING ? "心如止水，静候花开" :
                            status === TimerStatus.FAILED ? "别气馁，下一次会更好" :
                                "拖动圆环调整时间"}
                    </Text>
                </View>

                {/* Draggable Timer Circle */}
                <View
                    style={styles.timerWrapper}
                    onLayout={onTimerLayout}
                    {...(status === TimerStatus.IDLE ? panResponder.panHandlers : {})}
                >
                    <Animated.View style={[styles.timerOuter, { transform: [{ scale: pulseAnim }] }]}>
                        <Svg width={TIMER_SIZE} height={TIMER_SIZE} style={styles.svg}>
                            {/* Background Circle */}
                            <Circle
                                cx={TIMER_CENTER}
                                cy={TIMER_CENTER}
                                r={TIMER_RADIUS}
                                stroke="#d1fae5"
                                strokeWidth={10}
                                fill="rgba(209, 250, 229, 0.3)"
                            />
                            {/* Progress Circle (when running) */}
                            {status === TimerStatus.RUNNING && (
                                <Circle
                                    cx={TIMER_CENTER}
                                    cy={TIMER_CENTER}
                                    r={TIMER_RADIUS}
                                    stroke="#10b981"
                                    strokeWidth={10}
                                    fill="transparent"
                                    strokeDasharray={`${2 * Math.PI * TIMER_RADIUS}`}
                                    strokeDashoffset={`${2 * Math.PI * TIMER_RADIUS * (1 - runningProgress)}`}
                                    strokeLinecap="round"
                                    rotation={-90}
                                    origin={`${TIMER_CENTER}, ${TIMER_CENTER}`}
                                />
                            )}
                            {/* Selected time arc (when idle) */}
                            {status === TimerStatus.IDLE && (
                                <Circle
                                    cx={TIMER_CENTER}
                                    cy={TIMER_CENTER}
                                    r={TIMER_RADIUS}
                                    stroke="#10b981"
                                    strokeWidth={10}
                                    fill="transparent"
                                    strokeDasharray={`${2 * Math.PI * TIMER_RADIUS}`}
                                    strokeDashoffset={`${2 * Math.PI * TIMER_RADIUS * (1 - handleAngle / 360)}`}
                                    strokeLinecap="round"
                                    rotation={-90}
                                    origin={`${TIMER_CENTER}, ${TIMER_CENTER}`}
                                />
                            )}
                            {/* Draggable Handle (only in IDLE) */}
                            {status === TimerStatus.IDLE && (
                                <G>
                                    <Circle
                                        cx={handleX}
                                        cy={handleY}
                                        r={16}
                                        fill="#10b981"
                                        stroke="white"
                                        strokeWidth={4}
                                    />
                                </G>
                            )}
                        </Svg>

                        {/* Inner Content */}
                        <View style={styles.timerInner}>
                            <TouchableOpacity
                                onPress={() => status === TimerStatus.IDLE && setShowTreePicker(true)}
                                disabled={status !== TimerStatus.IDLE}
                            >
                                <Text style={styles.treeEmoji}>{getCurrentTreeStage()}</Text>
                            </TouchableOpacity>
                            <Text style={styles.timerText}>{displayTime}</Text>
                            {status === TimerStatus.RUNNING && (
                                <Text style={styles.encourageText}>{encourageMessage}</Text>
                            )}
                        </View>
                    </Animated.View>
                </View>

                {/* Growth Info Button */}
                {status === TimerStatus.RUNNING && (
                    <TouchableOpacity
                        style={styles.growthInfoButton}
                        onPress={() => setShowGrowthInfo(true)}
                    >
                        <Text style={styles.growthInfoText}>ℹ️ 成长阶段说明</Text>
                    </TouchableOpacity>
                )}

                {/* Duration Picker */}
                {status === TimerStatus.IDLE && (
                    <View style={styles.durationSection}>
                        <View style={styles.durationRow}>
                            {[15, 25, 45, 60].map(mins => (
                                <TouchableOpacity
                                    key={mins}
                                    style={[
                                        styles.durationButton,
                                        selectedMinutes === mins && styles.durationButtonActive
                                    ]}
                                    onPress={() => handleSelectDuration(mins)}
                                >
                                    <Text style={[
                                        styles.durationText,
                                        selectedMinutes === mins && styles.durationTextActive
                                    ]}>
                                        {mins}m
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                        <TouchableOpacity
                            style={styles.customButton}
                            onPress={() => setShowCustomDuration(true)}
                        >
                            <Text style={styles.customButtonText}>+ 自定义</Text>
                        </TouchableOpacity>
                    </View>
                )}


                {/* Ambient Sound Bar (only when running) */}
                <AmbientSoundBar isActive={status === TimerStatus.RUNNING} />

                {/* Action Button */}
                <View style={styles.buttonContainer}>
                    {status === TimerStatus.IDLE ? (
                        <TouchableOpacity onPress={handleStart} style={styles.startButton}>
                            <Text style={styles.startButtonEmoji}>🌱</Text>
                            <Text style={styles.startButtonText}>开始种植</Text>
                        </TouchableOpacity>
                    ) : status === TimerStatus.RUNNING ? (
                        <TouchableOpacity
                            onPress={() => {
                                Alert.alert('放弃专注?', '树木将会枯萎，确定要放弃吗？', [
                                    { text: '继续', style: 'cancel' },
                                    { text: '放弃', style: 'destructive', onPress: handleGiveUp }
                                ]);
                            }}
                            style={styles.giveUpButton}
                        >
                            <Text style={styles.giveUpButtonText}>✕ 放弃种植</Text>
                        </TouchableOpacity>
                    ) : null}
                </View>
            </ScrollView>

            {/* Level Panel Modal */}
            <Modal visible={showLevelPanel} transparent animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.levelPanelContent}>
                        <View style={styles.levelPanelHeader}>
                            <View style={styles.levelPanelBadge}>
                                <Text style={styles.levelPanelNumber}>{user?.level || 1}</Text>
                            </View>
                            <View>
                                <Text style={styles.levelPanelTitle}>{currentPrivilege.name}</Text>
                                <Text style={styles.levelPanelDesc}>{currentPrivilege.description}</Text>
                            </View>
                        </View>
                        <View style={styles.privilegeList}>
                            <Text style={styles.privilegeTitle}>当前特权</Text>
                            {currentPrivilege.unlocks.map((unlock, idx) => (
                                <View key={idx} style={styles.privilegeItem}>
                                    <Text style={styles.privilegeCheck}>✓</Text>
                                    <Text style={styles.privilegeText}>{unlock}</Text>
                                </View>
                            ))}
                        </View>
                        <TouchableOpacity
                            style={styles.modalCloseButton}
                            onPress={() => setShowLevelPanel(false)}
                        >
                            <Text style={styles.modalCloseText}>关闭</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* Coin Detail Modal */}
            <Modal visible={showCoinDetail} transparent animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.coinDetailContent}>
                        <Text style={styles.coinDetailEmoji}>🪙</Text>
                        <Text style={styles.coinDetailAmount}>{user?.coins || 0}</Text>
                        <Text style={styles.coinDetailLabel}>金币余额</Text>
                        <View style={styles.coinTips}>
                            <Text style={styles.coinTipTitle}>如何获得金币？</Text>
                            <Text style={styles.coinTipItem}>• 完成专注任务</Text>
                            <Text style={styles.coinTipItem}>• 达成每日目标</Text>
                            <Text style={styles.coinTipItem}>• 解锁成就奖励</Text>
                        </View>
                        <TouchableOpacity
                            style={styles.shopButton}
                            onPress={() => {
                                setShowCoinDetail(false);
                                (navigation as any).navigate('商店');
                            }}
                        >
                            <Text style={styles.shopButtonText}>🛒 前往商店</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.modalCancelButton}
                            onPress={() => setShowCoinDetail(false)}
                        >
                            <Text style={styles.modalCancelText}>关闭</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* Custom Duration Modal */}
            <Modal visible={showCustomDuration} transparent animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>自定义时长</Text>
                        <TextInput
                            style={styles.modalInput}
                            keyboardType="number-pad"
                            placeholder="输入分钟数 (5-180)"
                            value={customDuration}
                            onChangeText={setCustomDuration}
                            maxLength={3}
                        />
                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={styles.modalCancelButton}
                                onPress={() => setShowCustomDuration(false)}
                            >
                                <Text style={styles.modalCancelText}>取消</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.modalConfirmButton}
                                onPress={handleCustomDurationConfirm}
                            >
                                <Text style={styles.modalConfirmText}>确定</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Tree Picker Modal */}
            <Modal visible={showTreePicker} transparent animationType="slide">
                <View style={styles.modalOverlay}>
                    <View style={styles.treePickerContent}>
                        <Text style={styles.modalTitle}>选择树木</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                            {ownedTrees.map(tree => (
                                <TouchableOpacity
                                    key={tree.id}
                                    style={[
                                        styles.treeOption,
                                        selectedTreeType.id === tree.id && styles.treeOptionActive
                                    ]}
                                    onPress={() => {
                                        setSelectedTreeType(tree);
                                        setShowTreePicker(false);
                                    }}
                                >
                                    <Text style={styles.treeOptionEmoji}>{tree.emoji}</Text>
                                    <Text style={styles.treeOptionName}>{tree.name}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                        <TouchableOpacity
                            style={styles.modalCloseButton}
                            onPress={() => setShowTreePicker(false)}
                        >
                            <Text style={styles.modalCloseText}>关闭</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* Growth Info Modal */}
            <Modal visible={showGrowthInfo} transparent animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.growthInfoContent}>
                        <Text style={styles.modalTitle}>🌱 成长阶段</Text>
                        <Text style={styles.growthInfoDesc}>
                            你的{selectedTreeType.name}会随着专注时间逐渐成长！
                        </Text>
                        <View style={styles.stagesRow}>
                            {selectedTreeType.stages.map((stage, index) => (
                                <View key={index} style={styles.stageItem}>
                                    <Text style={styles.stageEmoji}>{stage}</Text>
                                    <Text style={styles.stageLabel}>
                                        {Math.round((index / selectedTreeType.stages.length) * 100)}%
                                    </Text>
                                </View>
                            ))}
                        </View>
                        <TouchableOpacity
                            style={styles.modalCloseButton}
                            onPress={() => setShowGrowthInfo(false)}
                        >
                            <Text style={styles.modalCloseText}>知道了</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    scrollView: { flex: 1 },
    scrollContent: { paddingTop: 50, paddingBottom: 100, alignItems: 'center', paddingHorizontal: 24 },

    warningOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(127, 29, 29, 0.95)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 100,
    },
    warningIcon: { fontSize: 64, marginBottom: 16 },
    warningTitle: { color: 'white', fontSize: 24, fontWeight: 'bold', marginBottom: 24 },
    warningCountdown: { color: 'white', fontSize: 72, fontWeight: '900' },
    warningSubtitle: { color: 'rgba(255,255,255,0.8)', fontSize: 16, marginTop: 16 },

    // Status Bar
    statusBar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
        marginBottom: 16,
    },
    levelContainer: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    levelBadge: {
        width: 48,
        height: 48,
        borderRadius: 16,
        backgroundColor: '#10b981',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#10b981',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    levelNumber: { color: 'white', fontSize: 20, fontWeight: '900' },
    lvLabel: { position: 'absolute', bottom: -4, right: -4, backgroundColor: '#fbbf24', paddingHorizontal: 4, paddingVertical: 2, borderRadius: 6 },
    lvText: { color: '#92400e', fontSize: 8, fontWeight: '900' },
    expContainer: { justifyContent: 'center' },
    expLabel: { fontSize: 10, color: '#6b7280', fontWeight: '600' },
    expBar: { width: 80, height: 6, backgroundColor: '#e5e7eb', borderRadius: 3, marginVertical: 4 },
    expFill: { height: '100%', backgroundColor: '#f59e0b', borderRadius: 3 },
    expText: { fontSize: 10, color: '#6b7280' },
    coinsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fef3c7',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        gap: 6,
        shadowColor: '#f59e0b',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 2,
    },
    coinsEmoji: { fontSize: 18 },
    coinsValue: { fontSize: 16, fontWeight: 'bold', color: '#d97706' },

    // Header
    header: { alignItems: 'center', marginBottom: 16 },
    title: { color: '#064e3b', fontSize: 24, fontWeight: '900', marginBottom: 4 },
    subtitle: { color: '#6ee7b7', fontSize: 13 },

    // Timer
    timerWrapper: { marginBottom: 16 },
    timerOuter: {
        width: TIMER_SIZE,
        height: TIMER_SIZE,
        justifyContent: 'center',
        alignItems: 'center',
    },
    svg: { position: 'absolute' },
    timerInner: {
        position: 'absolute',
        alignItems: 'center',
        justifyContent: 'center',
        width: TIMER_SIZE,
        height: TIMER_SIZE,
    },
    treeEmoji: { fontSize: 48, marginBottom: 4 },
    timerText: { fontSize: 42, fontWeight: 'bold', color: '#065f46' },
    encourageText: { fontSize: 12, color: '#6ee7b7', marginTop: 4, textAlign: 'center' },

    growthInfoButton: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 16,
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        marginBottom: 16,
    },
    growthInfoText: { fontSize: 13, color: '#10b981' },

    // Duration Picker
    durationSection: { alignItems: 'center', marginBottom: 16 },
    durationRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
    durationButton: {
        paddingHorizontal: 18,
        paddingVertical: 10,
        borderRadius: 18,
        backgroundColor: 'white',
        borderWidth: 2,
        borderColor: '#e5e7eb',
    },
    durationButtonActive: { backgroundColor: '#10b981', borderColor: '#10b981' },
    durationText: { fontSize: 14, fontWeight: '700', color: '#6b7280' },
    durationTextActive: { color: 'white' },
    customButton: {
        paddingHorizontal: 18,
        paddingVertical: 8,
        borderRadius: 14,
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
    },
    customButtonText: { fontSize: 13, color: '#10b981', fontWeight: '600' },

    // Action Buttons
    buttonContainer: { width: '100%', maxWidth: 280 },
    startButton: {
        flexDirection: 'row',
        backgroundColor: '#10b981',
        paddingVertical: 16,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        shadowColor: '#10b981',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    startButtonEmoji: { fontSize: 20 },
    startButtonText: { color: 'white', fontSize: 17, fontWeight: 'bold' },
    giveUpButton: {
        backgroundColor: 'white',
        paddingVertical: 14,
        borderRadius: 20,
        borderWidth: 2,
        borderColor: '#fecaca',
        alignItems: 'center',
    },
    giveUpButtonText: { color: '#ef4444', fontSize: 15, fontWeight: 'bold' },

    // Modals
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        backgroundColor: 'white',
        borderRadius: 24,
        padding: 24,
        width: '80%',
        alignItems: 'center',
    },
    modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#1f2937', marginBottom: 16 },
    modalInput: {
        width: '100%',
        borderWidth: 1,
        borderColor: '#e5e7eb',
        borderRadius: 12,
        padding: 14,
        fontSize: 16,
        textAlign: 'center',
        marginBottom: 16,
    },
    modalButtons: { flexDirection: 'row', gap: 12, width: '100%' },
    modalCancelButton: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: '#f3f4f6' },
    modalCancelText: { textAlign: 'center', color: '#6b7280', fontWeight: '600' },
    modalConfirmButton: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: '#10b981' },
    modalConfirmText: { textAlign: 'center', color: 'white', fontWeight: '600' },
    modalCloseButton: { marginTop: 16, padding: 14, borderRadius: 12, backgroundColor: '#10b981', width: '100%' },
    modalCloseText: { textAlign: 'center', color: 'white', fontWeight: '600' },

    // Level Panel
    levelPanelContent: {
        backgroundColor: 'white',
        borderRadius: 24,
        padding: 24,
        width: '85%',
        alignItems: 'center',
    },
    levelPanelHeader: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 20 },
    levelPanelBadge: {
        width: 60,
        height: 60,
        borderRadius: 20,
        backgroundColor: '#10b981',
        justifyContent: 'center',
        alignItems: 'center',
    },
    levelPanelNumber: { color: 'white', fontSize: 28, fontWeight: '900' },
    levelPanelTitle: { fontSize: 20, fontWeight: 'bold', color: '#1f2937' },
    levelPanelDesc: { fontSize: 13, color: '#6b7280', marginTop: 2 },
    privilegeList: { width: '100%', marginBottom: 16 },
    privilegeTitle: { fontSize: 12, fontWeight: '600', color: '#9ca3af', marginBottom: 8 },
    privilegeItem: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
    privilegeCheck: { color: '#10b981', fontSize: 14, fontWeight: 'bold' },
    privilegeText: { fontSize: 14, color: '#374151' },

    // Coin Detail
    coinDetailContent: {
        backgroundColor: 'white',
        borderRadius: 24,
        padding: 28,
        width: '80%',
        alignItems: 'center',
    },
    coinDetailEmoji: { fontSize: 48, marginBottom: 8 },
    coinDetailAmount: { fontSize: 36, fontWeight: '900', color: '#d97706' },
    coinDetailLabel: { fontSize: 14, color: '#6b7280', marginBottom: 20 },
    coinTips: { width: '100%', marginBottom: 20 },
    coinTipTitle: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 8 },
    coinTipItem: { fontSize: 12, color: '#6b7280', marginBottom: 4 },
    shopButton: {
        backgroundColor: '#fef3c7',
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 16,
        marginBottom: 12,
        width: '100%',
    },
    shopButtonText: { textAlign: 'center', color: '#d97706', fontWeight: '600' },

    // Tree Picker
    treePickerContent: {
        backgroundColor: 'white',
        borderRadius: 24,
        padding: 24,
        width: '90%',
        alignItems: 'center',
    },
    treeOption: {
        alignItems: 'center',
        padding: 16,
        marginHorizontal: 8,
        borderRadius: 16,
        backgroundColor: '#f3f4f6',
    },
    treeOptionActive: { backgroundColor: '#d1fae5', borderWidth: 2, borderColor: '#10b981' },
    treeOptionEmoji: { fontSize: 40, marginBottom: 8 },
    treeOptionName: { fontSize: 12, fontWeight: '600', color: '#374151' },

    // Growth Info Modal
    growthInfoContent: {
        backgroundColor: 'white',
        borderRadius: 24,
        padding: 24,
        width: '85%',
        alignItems: 'center',
    },
    growthInfoDesc: { fontSize: 14, color: '#6b7280', textAlign: 'center', marginBottom: 20 },
    stagesRow: { flexDirection: 'row', justifyContent: 'space-around', width: '100%' },
    stageItem: { alignItems: 'center' },
    stageEmoji: { fontSize: 32, marginBottom: 4 },
    stageLabel: { fontSize: 10, color: '#6b7280' },

    // Quick Actions
    quickActions: {
        flexDirection: 'row',
        gap: 8,
    },
    quickActionBtn: {
        width: 36,
        height: 36,
        borderRadius: 12,
        backgroundColor: '#d1fae5',
        justifyContent: 'center',
        alignItems: 'center',
    },
    quickActionIcon: {
        fontSize: 18,
    },
});
