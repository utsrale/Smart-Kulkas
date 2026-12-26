import { IconSymbol } from '@/components/ui/icon-symbol';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { showToast } from '@/components/ui/toast';
import { Theme } from '@/constants/theme';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    ScrollView,
    StyleSheet,
    Text, TouchableOpacity,
    View,
} from 'react-native';
import { SUPPORTED_LANGUAGES, changeLanguage } from '../../src/i18n';
import { clearAllData, getInventoryItems, getProfile } from '../../src/services/localStore';

export default function ProfileScreen() {
    const { t, i18n } = useTranslation();
    const [stats, setStats] = useState({ active: 0, used: 0, expired: 0 });
    const [profileName, setProfileName] = useState('User');
    const [confirmVisible, setConfirmVisible] = useState(false);

    const loadData = useCallback(async () => {
        try {
            const [inventory, profile] = await Promise.all([getInventoryItems(), getProfile()]);

            let active = 0;
            let used = 0;
            let expired = 0;
            const now = new Date();

            inventory.forEach((item) => {
                if (item.status === 'used') {
                    used++;
                } else if (item.expiredDate < now) {
                    expired++;
                } else {
                    active++;
                }
            });

            setStats({ active, used, expired });
            setProfileName(profile.name || 'User');
        } catch (error) {
            console.error('Gagal memuat statistik profil:', error);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [loadData])
    );

    const handleClearAll = () => {
        setConfirmVisible(true);
    };

    const confirmClearAll = async () => {
        setConfirmVisible(false);
        try {
            await clearAllData();
            loadData();
            showToast('success', t('settings.clearDone'));
        } catch (error) {
            console.error('Gagal menghapus data:', error);
            showToast('error', t('settings.clearFailed'));
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>{t('tabs.settings')}</Text>
            </View>
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* User Info Card */}
                <View style={styles.profileCard}>
                    <View style={styles.avatar}>
                        <Text style={styles.avatarText}>
                            {profileName.charAt(0).toUpperCase() || '?'}
                        </Text>
                    </View>
                    <Text style={styles.email}>{profileName}</Text>
                </View>

                {/* Stats */}
                <Text style={styles.sectionTitle}>{t('settings.inventorySummary')}</Text>
                <View style={styles.statsRow}>
                    <View style={[styles.statCard, { borderTopColor: Theme.colors.success }]}>
                        <Text style={styles.statNumber}>{stats.active}</Text>
                        <Text style={styles.statLabel}>{t('settings.active')}</Text>
                    </View>
                    <View style={[styles.statCard, { borderTopColor: Theme.colors.warning }]}>
                        <Text style={styles.statNumber}>{stats.used}</Text>
                        <Text style={styles.statLabel}>{t('settings.used')}</Text>
                    </View>
                    <View style={[styles.statCard, { borderTopColor: Theme.colors.danger }]}>
                        <Text style={styles.statNumber}>{stats.expired}</Text>
                        <Text style={styles.statLabel}>{t('settings.expired')}</Text>
                    </View>
                </View>

                {/* Language */}
                <Text style={styles.sectionTitle}>{t('settings.languageTitle')}</Text>
                <View style={styles.languageRow}>
                    {SUPPORTED_LANGUAGES.map(lang => {
                        const active = String(i18n.language || '').startsWith(lang.code);
                        return (
                            <TouchableOpacity
                                key={lang.code}
                                style={[styles.languageBtn, active && styles.languageBtnActive]}
                                onPress={() => changeLanguage(lang.code)}
                                activeOpacity={0.7}
                            >
                                <Text style={[styles.languageBtnText, active && styles.languageBtnTextActive]}>{lang.label}</Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>
                <Text style={styles.localHint}>{t('settings.languageHint')}</Text>

                {/* Data */}
                <Text style={[styles.sectionTitle, { marginTop: Theme.spacing.xl }]}>{t('settings.dataTitle')}</Text>
                <TouchableOpacity style={[styles.actionButton, { borderColor: Theme.colors.dangerBorder }]} onPress={handleClearAll}>
                    <IconSymbol name="trash.fill" size={19} color={Theme.colors.danger} />
                    <Text style={[styles.actionText, { color: Theme.colors.danger }]}>{t('settings.clearAll')}</Text>
                </TouchableOpacity>
                <Text style={styles.localHint}>
                    {t('settings.localHint')}
                </Text>

                {/* Konfirmasi hapus semua data */}
                <ConfirmModal
                    visible={confirmVisible}
                    title={t('settings.clearConfirmTitle')}
                    message={t('settings.clearConfirmMessage')}
                    confirmText={t('settings.clearAll')}
                    type="danger"
                    onConfirm={confirmClearAll}
                    onCancel={() => setConfirmVisible(false)}
                />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Theme.colors.bg,
    },
    header: {
        paddingTop: 56,
        paddingHorizontal: Theme.spacing.xl,
        paddingBottom: Theme.spacing.lg,
        backgroundColor: Theme.colors.surface,
        borderBottomWidth: 1,
        borderColor: Theme.colors.border,
    },
    headerTitle: {
        ...Theme.typography.title,
        color: Theme.colors.textPrimary,
    },
    content: {
        padding: Theme.spacing.xl,
        paddingBottom: 110,
    },
    profileCard: {
        backgroundColor: Theme.colors.surface,
        borderRadius: Theme.radius.lg,
        borderWidth: 1,
        borderColor: Theme.colors.border,
        padding: Theme.spacing.xxl,
        alignItems: 'center',
        marginBottom: Theme.spacing.xxl,
        ...Theme.shadows.card,
    },
    avatar: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: Theme.colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: Theme.spacing.md,
    },
    avatarText: {
        fontSize: 30,
        fontWeight: '800',
        color: Theme.colors.textOnPrimary,
    },
    email: {
        ...Theme.typography.cardTitle,
        color: Theme.colors.textPrimary,
    },
    sectionTitle: {
        ...Theme.typography.sectionTitle,
        color: Theme.colors.textPrimary,
        marginBottom: Theme.spacing.md,
    },
    statsRow: {
        flexDirection: 'row',
        gap: Theme.spacing.sm,
        marginBottom: Theme.spacing.xxl,
    },
    statCard: {
        flex: 1,
        backgroundColor: Theme.colors.surface,
        borderRadius: Theme.radius.md,
        borderWidth: 1,
        borderColor: Theme.colors.border,
        padding: Theme.spacing.lg,
        alignItems: 'center',
        borderTopWidth: 4,
        ...Theme.shadows.card,
    },
    statNumber: {
        ...Theme.typography.statNumber,
        color: Theme.colors.textPrimary,
    },
    statLabel: {
        ...Theme.typography.caption,
        color: Theme.colors.textSecondary,
        marginTop: 4,
    },
    languageRow: {
        flexDirection: 'row',
        gap: 10,
        marginBottom: Theme.spacing.sm,
    },
    languageBtn: {
        flex: 1,
        backgroundColor: Theme.colors.surface,
        borderRadius: Theme.radius.md,
        padding: 14,
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: Theme.colors.border,
    },
    languageBtnActive: {
        borderColor: Theme.colors.primaryDark,
        backgroundColor: Theme.colors.primarySoft,
    },
    languageBtnText: {
        fontSize: 14,
        fontWeight: '600',
        color: Theme.colors.textSecondary,
    },
    languageBtnTextActive: {
        color: Theme.colors.primaryDark,
        fontWeight: '700',
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Theme.colors.surface,
        borderRadius: Theme.radius.md,
        padding: Theme.spacing.lg,
        borderWidth: 1,
        borderColor: Theme.colors.border,
        gap: 10,
        marginBottom: Theme.spacing.sm,
        ...Theme.shadows.card,
    },
    actionText: {
        fontSize: 15,
        fontWeight: '600',
        color: Theme.colors.textPrimary,
    },
    localHint: {
        ...Theme.typography.caption,
        color: Theme.colors.textMuted,
        lineHeight: 18,
        marginTop: 2,
    },
});
