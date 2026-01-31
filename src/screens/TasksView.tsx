
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
    View, Text, TouchableOpacity, TextInput, FlatList,
    StyleSheet, Alert, Keyboard, Animated, Modal, Vibration
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { api } from '../services/api';
import { Task } from '../types';
import UserProfileHeader from '../components/UserProfileHeader';

// 时长选项
const DURATION_OPTIONS = [15, 25, 30, 45, 60, 90, 120];

export default function TasksView() {
    const navigation = useNavigation();
    const [tasks, setTasks] = useState<Task[]>([]);
    const [newTaskText, setNewTaskText] = useState('');
    const [selectedDuration, setSelectedDuration] = useState(25);
    const [showDurationPicker, setShowDurationPicker] = useState(false);
    const [showHint, setShowHint] = useState(false);
    const [loading, setLoading] = useState(true);
    const [customDuration, setCustomDuration] = useState('');
    const inputRef = useRef<TextInput>(null);
    const shakeAnim = useRef(new Animated.Value(0)).current;

    const loadTasks = useCallback(async () => {
        try {
            const data = await api.fetchTasks();
            setTasks(data);
        } catch (error) {
            console.error('Failed to load tasks:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadTasks();
    }, [loadTasks]);

    // 刷新任务列表 - 当页面获得焦点时
    useEffect(() => {
        const unsubscribe = navigation.addListener('focus', () => {
            loadTasks();
        });
        return unsubscribe;
    }, [navigation, loadTasks]);

    const triggerShake = () => {
        shakeAnim.setValue(0);
        Animated.sequence([
            Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
        ]).start();
    };

    const handleAddTask = async () => {
        if (!newTaskText.trim()) {
            // 无内容，显示提示
            Vibration.vibrate(50);
            setShowHint(true);
            triggerShake();
            inputRef.current?.focus();
            setTimeout(() => setShowHint(false), 3000);
            return;
        }

        try {
            Vibration.vibrate(30);
            const newTask = await api.createTask(newTaskText.trim(), selectedDuration);
            setTasks(prev => [...prev, newTask]);
            setNewTaskText('');
            setShowDurationPicker(false);
            Keyboard.dismiss();
        } catch (error) {
            Alert.alert('错误', '添加任务失败');
        }
    };

    const handleToggleTask = async (task: Task) => {
        try {
            Vibration.vibrate(20);
            const updated = await api.updateTask(task.id, { completed: !task.completed });
            setTasks(prev => prev.map(t => t.id === task.id ? updated : t));
        } catch (error) {
            Alert.alert('错误', '更新任务失败');
        }
    };

    const handleDeleteTask = (task: Task) => {
        Alert.alert('删除任务', `确定删除 "${task.text}"？`, [
            { text: '取消', style: 'cancel' },
            {
                text: '删除',
                style: 'destructive',
                onPress: async () => {
                    try {
                        await api.deleteTask(task.id);
                        setTasks(prev => prev.filter(t => t.id !== task.id));
                    } catch (error) {
                        Alert.alert('错误', '删除任务失败');
                    }
                }
            }
        ]);
    };

    const handleStartFocus = (task: Task) => {
        Vibration.vibrate(50);
        // 导航到专注页面并传递任务信息
        // @ts-ignore
        navigation.navigate('专注', {
            taskId: task.id,
            taskText: task.text,
            duration: task.duration
        });
    };

    const formatDuration = (minutes: number) => {
        if (minutes >= 60) {
            const hours = Math.floor(minutes / 60);
            const mins = minutes % 60;
            return mins > 0 ? `${hours}h${mins}m` : `${hours}h`;
        }
        return `${minutes}m`;
    };

    const handleCustomDuration = () => {
        const value = parseInt(customDuration);
        if (value >= 5 && value <= 180) {
            setSelectedDuration(value);
            setCustomDuration('');
        }
    };

    const incompleteTasks = tasks.filter(t => !t.completed);
    const completedTasks = tasks.filter(t => t.completed);

    const renderTask = ({ item: task }: { item: Task }) => (
        <TouchableOpacity
            style={[styles.taskItem, task.completed && styles.taskCompleted]}
            onPress={() => !task.completed && handleStartFocus(task)}
            onLongPress={() => handleDeleteTask(task)}
            activeOpacity={0.7}
        >
            {/* 左侧：复选框 */}
            <TouchableOpacity
                style={[styles.checkbox, task.completed && styles.checkboxChecked]}
                onPress={() => handleToggleTask(task)}
            >
                {task.completed && <Text style={styles.checkmark}>✓</Text>}
            </TouchableOpacity>

            {/* 中间：任务内容 */}
            <View style={styles.taskContent}>
                <Text style={[styles.taskText, task.completed && styles.taskTextCompleted]} numberOfLines={2}>
                    {task.text}
                </Text>
                <View style={styles.taskMeta}>
                    <View style={styles.metaItem}>
                        <Text style={styles.metaIcon}>⏱️</Text>
                        <Text style={styles.metaText}>{formatDuration(task.duration)}</Text>
                    </View>
                    {task.focused_minutes > 0 && (
                        <View style={styles.metaItem}>
                            <Text style={styles.metaIcon}>🎯</Text>
                            <Text style={styles.metaText}>已专注 {task.focused_minutes}m</Text>
                        </View>
                    )}
                    {task.completed_count > 0 && (
                        <View style={styles.completedBadge}>
                            <Text style={styles.badgeText}>✓ 完成{task.completed_count}次</Text>
                        </View>
                    )}
                </View>
            </View>

            {/* 右侧：开始按钮 */}
            {!task.completed && (
                <TouchableOpacity
                    style={styles.startButton}
                    onPress={() => handleStartFocus(task)}
                >
                    <Text style={styles.startButtonIcon}>▶</Text>
                    <Text style={styles.startButtonText}>开始</Text>
                </TouchableOpacity>
            )}
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <LinearGradient colors={['#dcfce7', '#f0fdf4']} style={StyleSheet.absoluteFillObject} />

            {/* User Profile Header - like web */}
            <UserProfileHeader />

            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.title}>专注清单</Text>
                <Text style={styles.subtitle}>PLAN YOUR FOCUS JOURNEY</Text>
            </View>

            {/* 添加任务区域 */}
            <View style={styles.addSection}>
                {/* 输入框行 */}
                <View style={styles.inputRow}>
                    <Animated.View style={[styles.inputWrapper, { transform: [{ translateX: shakeAnim }] }]}>
                        <TextInput
                            ref={inputRef}
                            style={[styles.input, showHint && styles.inputError]}
                            placeholder="添加一个新的目标..."
                            placeholderTextColor="#9ca3af"
                            value={newTaskText}
                            onChangeText={(text) => {
                                setNewTaskText(text);
                                if (text.trim()) setShowHint(false);
                            }}
                            onSubmitEditing={handleAddTask}
                            returnKeyType="done"
                        />
                        {showHint && (
                            <View style={styles.hintBubble}>
                                <Text style={styles.hintText}>请先输入待办事项内容 ✏️</Text>
                            </View>
                        )}
                    </Animated.View>

                    {/* 时长选择按钮 */}
                    <TouchableOpacity
                        style={[styles.durationButton, showDurationPicker && styles.durationButtonActive]}
                        onPress={() => setShowDurationPicker(!showDurationPicker)}
                    >
                        <Text style={styles.durationIcon}>⏱️</Text>
                        <Text style={styles.durationText}>{formatDuration(selectedDuration)}</Text>
                    </TouchableOpacity>

                    {/* 添加按钮 */}
                    <TouchableOpacity style={styles.addButton} onPress={handleAddTask}>
                        <Text style={styles.addButtonText}>+</Text>
                    </TouchableOpacity>
                </View>

                {/* 时长选择器 */}
                {showDurationPicker && (
                    <View style={styles.durationPicker}>
                        <Text style={styles.pickerLabel}>选择专注时长</Text>
                        <View style={styles.durationOptions}>
                            {DURATION_OPTIONS.map(duration => (
                                <TouchableOpacity
                                    key={duration}
                                    style={[
                                        styles.durationOption,
                                        selectedDuration === duration && styles.durationOptionActive
                                    ]}
                                    onPress={() => {
                                        Vibration.vibrate(10);
                                        setSelectedDuration(duration);
                                    }}
                                >
                                    <Text style={[
                                        styles.durationOptionText,
                                        selectedDuration === duration && styles.durationOptionTextActive
                                    ]}>
                                        {formatDuration(duration)}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                        {/* 自定义输入 */}
                        <View style={styles.customDurationRow}>
                            <TextInput
                                style={styles.customInput}
                                placeholder="自定义"
                                placeholderTextColor="#9ca3af"
                                keyboardType="number-pad"
                                value={customDuration}
                                onChangeText={setCustomDuration}
                                onSubmitEditing={handleCustomDuration}
                                maxLength={3}
                            />
                            <Text style={styles.customLabel}>分钟</Text>
                            <TouchableOpacity
                                style={styles.customConfirm}
                                onPress={handleCustomDuration}
                            >
                                <Text style={styles.customConfirmText}>确定</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                )}
            </View>

            {/* 任务列表 */}
            <FlatList
                data={incompleteTasks}
                renderItem={renderTask}
                keyExtractor={item => item.id}
                style={styles.list}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={
                    <View style={styles.emptyState}>
                        <View style={styles.emptyIcon}>
                            <Text style={styles.emptyEmoji}>📝</Text>
                        </View>
                        <Text style={styles.emptyText}>今日清单空空如也</Text>
                        <Text style={styles.emptyHint}>记录下你想完成的事情吧</Text>
                    </View>
                }
            />

            {/* 已完成区域 */}
            {completedTasks.length > 0 && (
                <View style={styles.completedSection}>
                    <Text style={styles.sectionTitle}>已完成 ({completedTasks.length})</Text>
                    <FlatList
                        data={completedTasks.slice(0, 5)}
                        renderItem={renderTask}
                        keyExtractor={item => item.id}
                        scrollEnabled={false}
                    />
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: { paddingHorizontal: 24, marginBottom: 16 },
    title: { fontSize: 28, fontWeight: '900', color: '#064e3b' },
    subtitle: { fontSize: 10, color: '#6ee7b7', marginTop: 4, letterSpacing: 2, fontWeight: '700' },

    addSection: { paddingHorizontal: 24, marginBottom: 16 },
    inputRow: { flexDirection: 'row', gap: 8 },
    inputWrapper: { flex: 1, position: 'relative' },
    input: {
        backgroundColor: 'white',
        borderRadius: 16,
        paddingHorizontal: 16,
        paddingVertical: 14,
        fontSize: 15,
        borderWidth: 1,
        borderColor: 'rgba(16, 185, 129, 0.1)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    inputError: { borderColor: '#f97316', borderWidth: 2 },
    hintBubble: {
        position: 'absolute',
        top: -40,
        left: 16,
        backgroundColor: '#f97316',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 4,
    },
    hintText: { color: 'white', fontSize: 12, fontWeight: '600' },

    durationButton: {
        backgroundColor: 'white',
        borderRadius: 16,
        paddingHorizontal: 12,
        height: 52,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        borderWidth: 1,
        borderColor: 'rgba(16, 185, 129, 0.1)',
    },
    durationButtonActive: { backgroundColor: '#d1fae5', borderColor: '#10b981' },
    durationIcon: { fontSize: 14 },
    durationText: { fontSize: 14, fontWeight: '700', color: '#065f46' },

    addButton: {
        backgroundColor: '#10b981',
        width: 52,
        height: 52,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#10b981',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    addButtonText: { color: 'white', fontSize: 28, fontWeight: 'bold' },

    durationPicker: {
        marginTop: 12,
        backgroundColor: 'white',
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: 'rgba(16, 185, 129, 0.1)',
    },
    pickerLabel: { fontSize: 12, color: '#6b7280', fontWeight: '600', marginBottom: 12 },
    durationOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    durationOption: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 12,
        backgroundColor: '#f0fdf4',
    },
    durationOptionActive: { backgroundColor: '#10b981' },
    durationOptionText: { fontSize: 14, fontWeight: '700', color: '#065f46' },
    durationOptionTextActive: { color: 'white' },
    customDurationRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 12,
        gap: 8,
    },
    customInput: {
        width: 80,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#e5e7eb',
        fontSize: 14,
        fontWeight: '600',
        textAlign: 'center',
    },
    customLabel: { fontSize: 12, color: '#6b7280' },
    customConfirm: {
        backgroundColor: '#10b981',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 10,
    },
    customConfirmText: { color: 'white', fontSize: 12, fontWeight: '600' },

    list: { flex: 1 },
    listContent: { paddingHorizontal: 24, paddingBottom: 16 },

    taskItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'white',
        borderRadius: 20,
        padding: 16,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: 'rgba(16, 185, 129, 0.1)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    taskCompleted: { opacity: 0.5 },

    checkbox: {
        width: 28,
        height: 28,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: '#d1d5db',
        marginRight: 12,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(16, 185, 129, 0.05)',
    },
    checkboxChecked: {
        backgroundColor: '#10b981',
        borderColor: '#10b981',
        shadowColor: '#10b981',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
    },
    checkmark: { color: 'white', fontSize: 14, fontWeight: 'bold' },

    taskContent: { flex: 1 },
    taskText: { fontSize: 15, color: '#1f2937', fontWeight: '700' },
    taskTextCompleted: { textDecorationLine: 'line-through', color: '#9ca3af' },
    taskMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
    metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    metaIcon: { fontSize: 12 },
    metaText: { fontSize: 11, color: '#6b7280', fontWeight: '500' },
    completedBadge: {
        backgroundColor: '#d1fae5',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 8,
    },
    badgeText: { fontSize: 10, color: '#059669', fontWeight: '600' },

    startButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#10b981',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 12,
        gap: 4,
        shadowColor: '#10b981',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
    },
    startButtonIcon: { color: 'white', fontSize: 10 },
    startButtonText: { color: 'white', fontSize: 12, fontWeight: '700' },

    emptyState: { alignItems: 'center', paddingVertical: 60 },
    emptyIcon: {
        width: 100,
        height: 100,
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        borderRadius: 50,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },
    emptyEmoji: { fontSize: 48 },
    emptyText: { fontSize: 18, fontWeight: '700', color: '#064e3b' },
    emptyHint: { fontSize: 13, color: '#6b7280', marginTop: 8 },

    completedSection: {
        paddingHorizontal: 24,
        paddingBottom: 100,
        borderTopWidth: 1,
        borderTopColor: '#e5e7eb',
        paddingTop: 16,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: '#6b7280',
        marginBottom: 12
    },
});
