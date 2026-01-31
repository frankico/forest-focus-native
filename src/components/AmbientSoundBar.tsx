
import React, { useState, useEffect, useRef } from 'react';
import {
    View, Text, TouchableOpacity, StyleSheet, Animated, Vibration,
    ActivityIndicator, Alert, LayoutAnimation, Platform, UIManager
} from 'react-native';
import { Audio } from 'expo-av';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android') {
    if (UIManager.setLayoutAnimationEnabledExperimental) {
        UIManager.setLayoutAnimationEnabledExperimental(true);
    }
}

interface AmbientSoundBarProps {
    isActive: boolean;
    onSoundChange?: (soundId: string | null) => void;
}

const AMBIENT_SOUNDS = [
    { id: 'rain', name: '雨声', emoji: '🌧️', color: '#60a5fa' },
    { id: 'forest', name: '森林', emoji: '🌲', color: '#22c55e' },
    { id: 'ocean', name: '海浪', emoji: '🌊', color: '#38bdf8' },
    { id: 'fire', name: '篝火', emoji: '🔥', color: '#f97316' },
    { id: 'wind', name: '微风', emoji: '💨', color: '#a3e635' },
    { id: 'night', name: '夜晚', emoji: '🌙', color: '#818cf8' },
];

// Local assets (using .wav as they are dummy files effectively, user can replace with mp3/wav)
// Make sure these files exist in assets/sounds/
const SOUND_FILES: { [key: string]: any } = {
    rain: require('../../assets/sounds/rain.wav'),
    forest: require('../../assets/sounds/forest.wav'),
    ocean: require('../../assets/sounds/ocean.wav'),
    fire: require('../../assets/sounds/fire.wav'),
    wind: require('../../assets/sounds/wind.wav'),
    night: require('../../assets/sounds/night.wav'),
};

export default function AmbientSoundBar({ isActive, onSoundChange }: AmbientSoundBarProps) {
    const [selectedSound, setSelectedSound] = useState<string | null>(null);
    const [volume, setVolume] = useState(0.5);
    const [isLoading, setIsLoading] = useState(false);
    const [isExpanded, setIsExpanded] = useState(false);
    const soundRef = useRef<Audio.Sound | null>(null);
    const pulseAnim = useRef(new Animated.Value(1)).current;

    // Cleanup sound on unmount
    useEffect(() => {
        return () => {
            if (soundRef.current) {
                soundRef.current.unloadAsync();
            }
        };
    }, []);

    // Stop sound when session ends
    useEffect(() => {
        if (!isActive && soundRef.current) {
            stopSound();
        }
    }, [isActive]);

    // Pulse animation for selected sound
    useEffect(() => {
        if (selectedSound && !isLoading) {
            Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, { toValue: 1.1, duration: 2000, useNativeDriver: true }),
                    Animated.timing(pulseAnim, { toValue: 1, duration: 2000, useNativeDriver: true }),
                ])
            ).start();
        } else {
            pulseAnim.setValue(1);
        }
    }, [selectedSound, isLoading]);

    const playSound = async (soundId: string) => {
        try {
            if (isLoading) return;
            setIsLoading(true);

            // Stop current sound if playing
            if (soundRef.current) {
                await soundRef.current.unloadAsync();
                soundRef.current = null;
            }

            // Configure audio mode
            await Audio.setAudioModeAsync({
                playsInSilentModeIOS: true,
                staysActiveInBackground: true,
                shouldDuckAndroid: true,
                playThroughEarpieceAndroid: false
            });

            // Load local asset
            const { sound } = await Audio.Sound.createAsync(
                SOUND_FILES[soundId],
                { isLooping: true, volume, shouldPlay: true }
            );

            soundRef.current = sound;

            setSelectedSound(soundId);
            onSoundChange?.(soundId);
            Vibration.vibrate(15);

            // Auto expand if not expanded? No, maybe keep it as is.
        } catch (error) {
            console.log('Error playing sound:', error);
            Alert.alert("播放失败", "无法加载音频文件，请检查文件完整性。");
        } finally {
            setIsLoading(false);
        }
    };

    const stopSound = async () => {
        try {
            if (soundRef.current) {
                await soundRef.current.unloadAsync();
                soundRef.current = null;
            }
        } catch (error) {
            console.log('Error stopping sound:', error);
        }
        setSelectedSound(null);
        onSoundChange?.(null);
        Vibration.vibrate(10);
    };

    const handleSoundPress = (soundId: string) => {
        if (selectedSound === soundId) {
            stopSound();
        } else {
            playSound(soundId);
        }
    };

    const toggleExpand = () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setIsExpanded(!isExpanded);
    };

    if (!isActive) {
        return null;
    }

    const currentSound = AMBIENT_SOUNDS.find(s => s.id === selectedSound);

    return (
        <View style={styles.container}>
            {/* Header / Collapsed View */}
            <TouchableOpacity
                style={styles.header}
                onPress={toggleExpand}
                activeOpacity={0.8}
            >
                <View style={styles.headerLeft}>
                    <Text style={styles.titleIcon}>🎵</Text>
                    <Text style={styles.title}>环境音效</Text>
                    {selectedSound && currentSound && (
                        <View style={styles.playingTag}>
                            <Text style={styles.playingEmoji}>{currentSound.emoji}</Text>
                            <Text style={[styles.playingText, { color: currentSound.color }]}>
                                {currentSound.name}ing...
                            </Text>
                        </View>
                    )}
                </View>

                <View style={styles.headerRight}>
                    {selectedSound && (
                        <TouchableOpacity onPress={stopSound} style={styles.stopButtonSmall}>
                            <Text style={styles.stopButtonText}>∎</Text>
                        </TouchableOpacity>
                    )}
                    <Text style={styles.expandIcon}>{isExpanded ? '▲' : '▼'}</Text>
                </View>
            </TouchableOpacity>

            {/* Grid View (Collapsible) */}
            {isExpanded && (
                <View style={styles.soundGrid}>
                    {AMBIENT_SOUNDS.map(sound => {
                        const isSelected = selectedSound === sound.id;
                        return (
                            <TouchableOpacity
                                key={sound.id}
                                style={[
                                    styles.soundButton,
                                    isSelected && styles.soundButtonActive
                                ]}
                                onPress={() => handleSoundPress(sound.id)}
                                disabled={isLoading}
                                activeOpacity={0.7}
                            >
                                {isSelected && (
                                    <View style={[styles.activeBg, { backgroundColor: sound.color + '15' }]} />
                                )}

                                <Animated.Text
                                    style={[
                                        styles.soundEmoji,
                                        isSelected && { transform: [{ scale: pulseAnim }] }
                                    ]}
                                >
                                    {sound.emoji}
                                </Animated.Text>

                                <Text style={[
                                    styles.soundName,
                                    isSelected && { color: sound.color, fontWeight: '700' }
                                ]}>
                                    {sound.name}
                                </Text>

                                {isSelected && !isLoading && (
                                    <View style={[styles.playingIndicator, { backgroundColor: sound.color }]} />
                                )}
                            </TouchableOpacity>
                        );
                    })}
                </View>
            )}

            {isLoading && (
                <View style={styles.loadingOverlay}>
                    <ActivityIndicator color="#10b981" />
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        borderRadius: 24,
        marginHorizontal: 24,
        marginBottom: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 3,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.6)',
        overflow: 'hidden', // for animation
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    titleIcon: { fontSize: 18 },
    title: {
        fontSize: 15,
        fontWeight: '700',
        color: '#1f2937',
    },
    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    expandIcon: {
        fontSize: 12,
        color: '#9ca3af',
    },
    playingTag: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f3f4f6',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
        marginLeft: 8,
        gap: 4,
    },
    playingEmoji: { fontSize: 12 },
    playingText: { fontSize: 10, fontWeight: '600' },

    stopButtonSmall: {
        width: 24,
        height: 24,
        backgroundColor: '#fee2e2',
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    stopButtonText: {
        fontSize: 10,
        fontWeight: '900',
        color: '#ef4444',
    },

    soundGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
        justifyContent: 'space-between',
        padding: 16,
        paddingTop: 0,
    },
    soundButton: {
        width: '30%',
        aspectRatio: 1,
        backgroundColor: '#ffffff',
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.03,
        shadowRadius: 4,
        elevation: 2,
        borderWidth: 2,
        borderColor: 'transparent',
        overflow: 'hidden',
    },
    soundButtonActive: {
        borderColor: '#10b981',
        elevation: 4,
        shadowColor: '#10b981',
        shadowOpacity: 0.15,
        backgroundColor: '#fff',
    },
    activeBg: {
        ...StyleSheet.absoluteFillObject,
    },
    soundEmoji: {
        fontSize: 28,
        marginBottom: 4,
    },
    soundName: {
        fontSize: 12,
        color: '#9ca3af',
        fontWeight: '500',
    },
    playingIndicator: {
        position: 'absolute',
        top: 8,
        right: 8,
        width: 6,
        height: 6,
        borderRadius: 3,
    },
    loadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(255,255,255,0.3)',
        justifyContent: 'center',
        alignItems: 'center',
    }
});
