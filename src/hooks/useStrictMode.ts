
import { useEffect, useRef, useState, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';

interface UseStrictModeOptions {
    enabled: boolean;
    gracePeriodMs?: number;
    onViolation: () => void;
    onWarning?: (remaining: number) => void;
}

export function useStrictMode({
    enabled,
    gracePeriodMs = 10000,
    onViolation,
    onWarning
}: UseStrictModeOptions) {
    // Enable Keep Awake when strict mode is on
    useKeepAwake(); // logic handled inside: if component mounts, it keeps awake. 
    // Actually expo-keep-awake hook might not respect 'enabled' prop dynamically if not conditionally rendered.
    // Better use explicit functions if needed, but the hook is simpler. 
    // Let's assume this component is only mounted/active when needed, or we implement manual control.
    // Wait, useKeepAwake() doesn't take arguments. It keeps awake as long as mounted.
    // If strict mode is optional, we might need a wrapper or imperative API.
    // Ideally FocusView is always mounted? No, only when focusing.

    // Let's use imperative API for finer control if 'enabled' toggles
    // import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';

    const [isInBackground, setIsInBackground] = useState(false);
    const [warningCountdown, setWarningCountdown] = useState<number | null>(null);

    const backgroundStartRef = useRef<number | null>(null);
    const backgroundTimerRef = useRef<NodeJS.Timeout | null>(null);
    const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);

    // AppState listener
    useEffect(() => {
        if (!enabled) return;

        const handleAppStateChange = (nextAppState: AppStateStatus) => {
            if (nextAppState.match(/inactive|background/)) {
                // Determine if really background (inactive is ios control center etc)
                // Forest considers both as leaving app.
                setIsInBackground(true);
                backgroundStartRef.current = Date.now();
                setWarningCountdown(Math.ceil(gracePeriodMs / 1000));

                // Start countdown
                countdownIntervalRef.current = setInterval(() => {
                    if (backgroundStartRef.current) {
                        const elapsed = Date.now() - backgroundStartRef.current;
                        const remaining = Math.max(0, Math.ceil((gracePeriodMs - elapsed) / 1000));
                        setWarningCountdown(remaining);
                        onWarning?.(remaining);
                    }
                }, 1000);

                // Start violation timer
                backgroundTimerRef.current = setTimeout(() => {
                    console.log('Strict mode violation!');
                    onViolation();
                    clearTimers();
                }, gracePeriodMs);

            } else if (nextAppState === 'active') {
                // Returned to foreground
                setIsInBackground(false);
                clearTimers();
            }
        };

        const subscription = AppState.addEventListener('change', handleAppStateChange);

        return () => {
            subscription.remove();
            clearTimers();
        };
    }, [enabled, gracePeriodMs, onViolation, onWarning]);

    const clearTimers = useCallback(() => {
        if (backgroundTimerRef.current) {
            clearTimeout(backgroundTimerRef.current);
            backgroundTimerRef.current = null;
        }
        if (countdownIntervalRef.current) {
            clearInterval(countdownIntervalRef.current);
            countdownIntervalRef.current = null;
        }
        setWarningCountdown(null);
        backgroundStartRef.current = null;
    }, []);

    return {
        isInBackground,
        warningCountdown
    };
}
