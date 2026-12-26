import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Theme } from '@/constants/theme';
import { IconSymbol } from './icon-symbol';

export type ToastType = 'success' | 'error' | 'info';

interface ToastData {
    type: ToastType;
    message: string;
}

const TOAST_STYLES: Record<ToastType, {
    icon: 'checkmark.circle.fill' | 'exclamationmark.triangle.fill' | 'exclamationmark.circle.fill';
    color: string;
    bg: string;
    border: string;
}> = {
    success: { icon: 'checkmark.circle.fill', color: Theme.colors.success, bg: Theme.colors.successBg, border: Theme.colors.successBorder },
    error: { icon: 'exclamationmark.triangle.fill', color: Theme.colors.danger, bg: Theme.colors.dangerBg, border: Theme.colors.dangerBorder },
    info: { icon: 'exclamationmark.circle.fill', color: Theme.colors.info, bg: Theme.colors.infoBg, border: Theme.colors.infoBorder },
};

// Registrasi global agar showToast bisa dipanggil dari mana saja setelah AppToast ter-mount.
let showToastFn: ((type: ToastType, message: string) => void) | null = null;

// Root toast — mount sekali di root layout.
// Implementasi custom (tanpa library) karena animasi library tidak jalan
// di stack ini (React Compiler + RN Web); pakai pola animasi yang sama
// dengan splash screen yang sudah terbukti bekerja.
export function AppToast() {
    const [current, setCurrent] = useState<ToastData | null>(null);
    const opacity = useRef(new Animated.Value(0)).current;
    const translateY = useRef(new Animated.Value(-16)).current;

    useEffect(() => {
        showToastFn = (type, message) => setCurrent({ type, message });
        return () => { showToastFn = null; };
    }, []);

    useEffect(() => {
        if (!current) return;

        opacity.setValue(0);
        translateY.setValue(-16);

        Animated.parallel([
            Animated.timing(opacity, { toValue: 1, duration: 250, useNativeDriver: true }),
            Animated.spring(translateY, { toValue: 0, friction: 8, tension: 60, useNativeDriver: true }),
        ]).start();

        const timer = setTimeout(() => {
            Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }).start(({ finished }) => {
                if (finished) setCurrent(null);
            });
        }, 3000);

        return () => clearTimeout(timer);
    }, [current, opacity, translateY]);

    if (!current) return null;

    const s = TOAST_STYLES[current.type];
    return (
        <View style={styles.wrapper} pointerEvents="box-none">
            <Animated.View style={[styles.card, { backgroundColor: s.bg, borderColor: s.border, opacity, transform: [{ translateY }] }]}>
                <IconSymbol name={s.icon} size={22} color={s.color} />
                <Text style={styles.text}>{current.message}</Text>
            </Animated.View>
        </View>
    );
}

// Helper untuk memunculkan notifikasi in-app (bukan dialog browser/sistem).
export const showToast = (type: ToastType, message: string) => {
    showToastFn?.(type, message);
};

const styles = StyleSheet.create({
    wrapper: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 100,
        alignItems: 'center',
        zIndex: 2000,
        elevation: 2000,
    },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        borderRadius: Theme.radius.md,
        borderWidth: 1,
        paddingHorizontal: Theme.spacing.lg,
        paddingVertical: 14,
        marginHorizontal: Theme.spacing.lg,
        maxWidth: 480,
        width: '92%',
        ...Theme.shadows.elevated,
    },
    text: {
        flex: 1,
        fontSize: 14,
        fontWeight: '600',
        color: Theme.colors.textPrimary,
    },
});
