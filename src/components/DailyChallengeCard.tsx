
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Vibration } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';

interface DailyChallengeProps {
    onStartChallenge?: (minutes: number) => void;
    currentFocusMinutes?: number;
}

const CHALLENGES = [
    { id: 1, title: '早起专注', description: '早上8点前完成一次专注', minutes: 25, reward: 50 },
    { id: 2, title: '深度专注', description: '完成一次45分钟以上的专注', minutes: 45, reward: 100 },
    { id: 3, title: '专注马拉松', description: '今日累计专注120分钟', minutes: 120, reward: 200 },
    { id: 4, title: '快速启动', description: '完成一个15分钟专注', minutes: 15, reward: 30 },
    { id: 5, title: '持续专注', description: '完成3次专注任务', sessions: 3, reward: 150 },
];

const STORAGE_KEY = 'forest_focus_daily_challenge';

export default function DailyChallengeCard({ onStartChallenge, currentFocusMinutes = 0 }: DailyChallengeProps) {
    const [challenge, setChallenge] = useState<typeof CHALLENGES[0] | null>(null);
    const [progress, setProgress] = useState(0);
    const [isCompleted, setIsCompleted] = useState(false);
    const [showReward, setShowReward] = useState(false);
    const progressAnim = useRef(new Animated.Value(0)).current;

    useFocusEffect(
        useCallback(() => {
            loadChallenge();
        }, [])
    );

    const loadChallenge = async () => {
        try {
            const stored = await AsyncStorage.getItem(STORAGE_KEY);
            const today = new Date().toDateString();

            if (stored) {
                const data = JSON.parse(stored);
                if (data.date === today) {
                    setChallenge(data.challenge);
                    setProgress(data.progress);
                    setIsCompleted(data.completed);
                    animateProgress(data.progress);
                    return;
                }
            }

            // New day - assign random challenge
            const randomChallenge = CHALLENGES[Math.floor(Math.random() * CHALLENGES.length)];
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({
                date: today,
                challenge: randomChallenge,
                progress: 0,
                completed: false
            }));
            setChallenge(randomChallenge);
            setProgress(0);
            setIsCompleted(false);
        } catch (error) {
            console.error('Failed to load challenge:', error);
        }
    };

    const animateProgress = (value: number) => {
        Animated.timing(progressAnim, {
            toValue: value,
            duration: 500,
            useNativeDriver: false
        }).start();
    };

    const updateProgress = async (newProgress: number) => {
        if (!challenge || isCompleted) return;

        const targetValue = challenge.minutes || (challenge.sessions ? challenge.sessions * 25 : 100);
        const progressPercent = Math.min(1, newProgress / targetValue);

        setProgress(progressPercent * 100);
        animateProgress(progressPercent * 100);

        const completed = progressPercent >= 1;
        if (completed && !isCompleted) {
            setIsCompleted(true);
            setShowReward(true);
            Vibration.vibrate([100, 100, 100, 100]);

            // Award coins would go here via API
            setTimeout(() => setShowReward(false), 3000);
        }

        const today = new Date().toDateString();
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({
            date: today,
            challenge,
            progress: progressPercent * 100,
            completed
        }));
    };

    // Update progress when focus minutes change
    useEffect(() => {
        if (challenge && currentFocusMinutes > 0) {
            updateProgress(currentFocusMinutes);
        }
    }, [currentFocusMinutes]);

    if (!challenge) {
        return null;
    }

    const progressWidth = progressAnim.interpolate({
        inputRange: [0, 100],
        outputRange: ['0%', '100%']
    });

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View style={styles.headerLeft}>
                    <Text style={styles.badge}>每日挑战</Text>
                    <Text style={styles.title}>{challenge.title}</Text>
                </View>
                <View style={styles.rewardBadge}>
                    <Text style={styles.rewardText}>🪙 +{challenge.reward}</Text>
                </View>
            </View>

            <Text style={styles.description}>{challenge.description}</Text>

            <View style={styles.progressContainer}>
                <View style={styles.progressBar}>
                    <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
                </View>
                <Text style={styles.progressText}>
                    {isCompleted ? '✓ 已完成' : `${Math.round(progress)}%`}
                </Text>
            </View>

            {!isCompleted && onStartChallenge && (
                <TouchableOpacity
                    style={styles.startButton}
                    onPress={() => {
                        Vibration.vibrate(20);
                        onStartChallenge(challenge.minutes || 25);
                    }}
                >
                    <Text style={styles.startButtonText}>开始挑战</Text>
                </TouchableOpacity>
            )}

            {isCompleted && (
                <View style={styles.completedBadge}>
                    <Text style={styles.completedText}>🎉 恭喜完成今日挑战！</Text>
                </View>
            )}

            {showReward && (
                <Animated.View style={styles.rewardPopup}>
                    <Text style={styles.rewardPopupText}>+{challenge.reward} 🪙</Text>
                </Animated.View>
            )}
        </View>
    );
}

import { useRef } from 'react';

const styles = StyleSheet.create({
    container: {
        backgroundColor: 'white',
        borderRadius: 20,
        padding: 18,
        marginHorizontal: 24,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 8,
    },
    headerLeft: { flex: 1 },
    badge: {
        fontSize: 10,
        fontWeight: '700',
        color: '#f59e0b',
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: 4,
    },
    title: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#1f2937',
    },
    rewardBadge: {
        backgroundColor: '#fef3c7',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 10,
    },
    rewardText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#d97706',
    },
    description: {
        fontSize: 13,
        color: '#6b7280',
        marginBottom: 12,
    },
    progressContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 12,
    },
    progressBar: {
        flex: 1,
        height: 8,
        backgroundColor: '#e5e7eb',
        borderRadius: 4,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        backgroundColor: '#10b981',
        borderRadius: 4,
    },
    progressText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#6b7280',
        minWidth: 45,
        textAlign: 'right',
    },
    startButton: {
        backgroundColor: '#f0fdf4',
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
    },
    startButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#10b981',
    },
    completedBadge: {
        backgroundColor: '#d1fae5',
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
    },
    completedText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#059669',
    },
    rewardPopup: {
        position: 'absolute',
        top: '50%',
        left: '50%',
        backgroundColor: '#fef3c7',
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: 20,
        transform: [{ translateX: -40 }, { translateY: -20 }],
    },
    rewardPopupText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#d97706',
    },
});
