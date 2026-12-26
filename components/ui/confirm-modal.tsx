import React from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Theme } from '@/constants/theme';
import { IconSymbol } from './icon-symbol';

interface ConfirmModalProps {
    visible: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    onCancel: () => void;
    confirmText?: string;
    cancelText?: string;
    type?: 'danger' | 'info';
}

export function ConfirmModal({
    visible,
    title,
    message,
    onConfirm,
    onCancel,
    confirmText,
    cancelText,
    type = 'danger'
}: ConfirmModalProps) {
    const { t } = useTranslation();
    return (
        <Modal
            transparent
            visible={visible}
            animationType="fade"
            onRequestClose={onCancel}
        >
            <Pressable style={styles.overlay} onPress={onCancel}>
                <Pressable style={styles.content}>
                    <View style={[styles.iconContainer, { backgroundColor: type === 'danger' ? Theme.colors.dangerBg : Theme.colors.primarySoft }]}>
                        <IconSymbol
                            name={type === 'danger' ? "trash.fill" : "exclamationmark.circle.fill"}
                            size={28}
                            color={type === 'danger' ? Theme.colors.danger : Theme.colors.primary}
                        />
                    </View>

                    <Text style={styles.title}>{title}</Text>
                    <Text style={styles.message}>{message}</Text>

                    <View style={styles.buttonContainer}>
                        <TouchableOpacity style={styles.cancelBtn} onPress={onCancel}>
                            <Text style={styles.cancelBtnText}>{cancelText || t('common.cancel')}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.confirmBtn, { backgroundColor: type === 'danger' ? Theme.colors.danger : Theme.colors.primaryDark }]}
                            onPress={onConfirm}
                        >
                            <Text style={styles.confirmBtnText}>{confirmText || t('common.delete')}</Text>
                        </TouchableOpacity>
                    </View>
                </Pressable>
            </Pressable>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: Theme.colors.overlay,
        justifyContent: 'center',
        alignItems: 'center',
        padding: Theme.spacing.xxl,
    },
    content: {
        backgroundColor: Theme.colors.surface,
        borderRadius: Theme.radius.xl,
        borderWidth: 1,
        borderColor: Theme.colors.border,
        padding: Theme.spacing.xxl,
        width: '100%',
        maxWidth: 400,
        alignItems: 'center',
        ...Theme.shadows.elevated,
    },
    iconContainer: {
        width: 64,
        height: 64,
        borderRadius: 32,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: Theme.spacing.xl,
    },
    title: {
        fontSize: 20,
        fontWeight: '700',
        color: Theme.colors.textPrimary,
        marginBottom: Theme.spacing.md,
        textAlign: 'center',
    },
    message: {
        ...Theme.typography.body,
        color: Theme.colors.textSecondary,
        textAlign: 'center',
        marginBottom: 28,
    },
    buttonContainer: {
        flexDirection: 'row',
        gap: Theme.spacing.md,
        width: '100%',
    },
    cancelBtn: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: Theme.radius.md,
        backgroundColor: Theme.colors.surfaceMuted,
        alignItems: 'center',
    },
    cancelBtnText: {
        fontSize: 15,
        fontWeight: '600',
        color: Theme.colors.textSecondary,
    },
    confirmBtn: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: Theme.radius.md,
        alignItems: 'center',
    },
    confirmBtnText: {
        fontSize: 15,
        fontWeight: '700',
        color: Theme.colors.textOnPrimary,
    },
});
