
import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import Animated, { useSharedValue, useAnimatedProps, withTiming, Easing } from 'react-native-reanimated';

interface TimerCircleProps {
    progress: number; // 0 to 1
    size: number;
    strokeWidth: number;
    children?: React.ReactNode;
    color?: string;
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const TimerCircle: React.FC<TimerCircleProps> = ({
    progress,
    size,
    strokeWidth,
    children,
    color = "#10b981" // emerald-500
}) => {
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;

    // Reverse logic: progress 0 -> full circle, progress 1 -> empty
    // But usually for timer: 100% (1.0) means complete (full circle or empty?)
    // In Forest Focus web: It fills up. Let's assume progress 0->1 fills the circle.

    const animatedProps = useAnimatedProps(() => {
        return {
            strokeDashoffset: withTiming(circumference * (1 - progress), {
                duration: 500,
                easing: Easing.linear
            })
        };
    });

    return (
        <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
            <Svg width={size} height={size}>
                <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
                    {/* Background Circle */}
                    <Circle
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        stroke="#e5e7eb" // gray-200
                        strokeWidth={strokeWidth}
                        fill="transparent"
                    />
                    {/* Progress Circle */}
                    <AnimatedCircle
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        stroke={color}
                        strokeWidth={strokeWidth}
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        animatedProps={animatedProps}
                        fill="transparent"
                    />
                </G>
            </Svg>
            <View style={StyleSheet.absoluteFillObject} className="justify-center items-center">
                {children}
            </View>
        </View>
    );
};

export default TimerCircle;
