import { Theme } from '@/constants/theme';
import { CATEGORY_KEYS, CATEGORIES } from '@/src/utils/categoryDefaults';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { IconSymbol } from './icon-symbol';

export interface PickerItem {
    name: string;
    category: string; // kategori key (sayur, buah, ...)
    daysLeft: number; // sisa hari sebelum kedaluwarsa
}

interface IngredientPickerProps {
    visible: boolean;
    items: PickerItem[];
    selected: string[]; // nama bahan yang terpilih
    onToggle: (name: string) => void;
    onSelectAll: () => void;
    onClear: () => void;
    onGenerate: () => void;
    onClose: () => void;
}

/**
 * Bottom-sheet picker untuk memilih bahan masak.
 * Muncul dari bawah layar, dikelompokkan per kategori, dengan pencarian.
 */
export function IngredientPicker({
    visible,
    items,
    selected,
    onToggle,
    onSelectAll,
    onClear,
    onGenerate,
    onClose,
}: IngredientPickerProps) {
    const { t } = useTranslation();
    const [query, setQuery] = useState('');

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return items;
        return items.filter((it) => it.name.toLowerCase().includes(q));
    }, [items, query]);

    // Kelompokkan per kategori, urut sesuai CATEGORY_KEYS
    const groups = useMemo(() => {
        const byKey = new Map<string, PickerItem[]>();
        for (const it of filtered) {
            const list = byKey.get(it.category) ?? [];
            list.push(it);
            byKey.set(it.category, list);
        }
        return CATEGORY_KEYS
            .filter((key) => byKey.has(key))
            .map((key) => ({ key, list: byKey.get(key)! }));
    }, [filtered]);

    return (
        <Modal
            transparent
            visible={visible}
            animationType="slide"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <Pressable style={styles.backdrop} onPress={onClose} />

                <View style={styles.sheet}>
                    {/* Header */}
                    <View style={styles.header}>
                        <View style={styles.headerText}>
                            <Text style={styles.title}>{t('recipes.selectTitle')}</Text>
                            <Text style={styles.subtitle}>{t('recipes.pickerSubtitle')}</Text>
                        </View>
                        <View style={styles.countBadge}>
                            <Text style={styles.countText}>{selected.length}/{items.length}</Text>
                        </View>
                    </View>

                    {/* Search */}
                    <View style={styles.searchWrap}>
                        <IconSymbol name="magnifyingglass" size={18} color={Theme.colors.textMuted} />
                        <TextInput
                            style={styles.searchInput}
                            placeholder={t('recipes.searchPlaceholder')}
                            placeholderTextColor={Theme.colors.textMuted}
                            value={query}
                            onChangeText={setQuery}
                            autoCorrect={false}
                        />
                        {query.length > 0 && (
                            <TouchableOpacity onPress={() => setQuery('')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                                <IconSymbol name="xmark" size={18} color={Theme.colors.textMuted} />
                            </TouchableOpacity>
                        )}
                    </View>

                    {/* Select All / Clear */}
                    <View style={styles.actionsRow}>
                        <TouchableOpacity onPress={onSelectAll} hitSlop={{ top: 8, bottom: 8 }}>
                            <Text style={styles.actionText}>{t('recipes.selectAll')}</Text>
                        </TouchableOpacity>
                        <View style={styles.actionDivider} />
                        <TouchableOpacity onPress={onClear} hitSlop={{ top: 8, bottom: 8 }}>
                            <Text style={styles.actionText}>{t('recipes.clear')}</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Grouped list */}
                    <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
                        {groups.length === 0 ? (
                            <Text style={styles.noResult}>{t('recipes.searchEmpty')}</Text>
                        ) : (
                            groups.map((group) => (
                                <View key={group.key} style={styles.group}>
                                    <View style={styles.groupHeader}>
                                        <Text style={styles.groupIcon}>{CATEGORIES[group.key]?.icon ?? '📦'}</Text>
                                        <Text style={styles.groupTitle}>
                                            {t(`category.${group.key}`).toUpperCase()}
                                        </Text>
                                        <Text style={styles.groupCount}>{group.list.length}</Text>
                                    </View>
                                    {group.list.map((item) => {
                                        const isSelected = selected.includes(item.name);
                                        return (
                                            <TouchableOpacity
                                                key={item.name}
                                                style={styles.row}
                                                onPress={() => onToggle(item.name)}
                                                activeOpacity={0.7}
                                            >
                                                <IconSymbol
                                                    name={isSelected ? 'checkmark.circle.fill' : 'checkmark.circle'}
                                                    size={22}
                                                    color={isSelected ? Theme.colors.success : Theme.colors.borderStrong}
                                                />
                                                <Text style={[styles.rowName, isSelected && styles.rowNameSelected]}>
                                                    {item.name}
                                                </Text>
                                                <Text style={styles.rowDays}>
                                                    {item.daysLeft <= 0
                                                        ? t('fridge.expired')
                                                        : t('fridge.daysLeft', { count: item.daysLeft })}
                                                </Text>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>
                            ))
                        )}
                        <View style={{ height: 12 }} />
                    </ScrollView>

                    {/* Footer */}
                    <View style={styles.footer}>
                        <TouchableOpacity style={styles.cancelBtn} onPress={onClose} activeOpacity={0.7}>
                            <Text style={styles.cancelText}>{t('common.cancel')}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.generateBtn, selected.length === 0 && styles.generateBtnDisabled]}
                            onPress={onGenerate}
                            disabled={selected.length === 0}
                            activeOpacity={0.85}
                        >
                            <Text style={styles.generateText}>
                                {t('recipes.generateShort', { count: selected.length })}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: Theme.colors.overlay,
    },
    sheet: {
        backgroundColor: Theme.colors.surface,
        borderTopLeftRadius: Theme.radius.xl,
        borderTopRightRadius: Theme.radius.xl,
        borderTopWidth: 1,
        borderColor: Theme.colors.border,
        paddingTop: Theme.spacing.xl,
        paddingHorizontal: Theme.spacing.xl,
        maxHeight: '78%',
        ...Theme.shadows.sheet,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        marginBottom: 14,
    },
    headerText: { flex: 1, paddingRight: Theme.spacing.md },
    title: {
        fontSize: 20,
        fontWeight: '800',
        color: Theme.colors.textPrimary,
    },
    subtitle: {
        ...Theme.typography.bodySmall,
        color: Theme.colors.textSecondary,
        marginTop: Theme.spacing.xs,
    },
    countBadge: {
        backgroundColor: Theme.colors.primarySoft,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: Theme.radius.sm,
        minWidth: 44,
        alignItems: 'center',
    },
    countText: {
        fontSize: 13,
        fontWeight: '800',
        color: Theme.colors.primaryDark,
    },
    searchWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Theme.colors.surfaceMuted,
        borderRadius: Theme.radius.md,
        paddingHorizontal: Theme.spacing.md,
        height: 44,
        gap: Theme.spacing.sm,
    },
    searchInput: {
        flex: 1,
        fontSize: 15,
        color: Theme.colors.textPrimary,
    },
    actionsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: Theme.spacing.md,
    },
    actionText: {
        fontSize: 13,
        fontWeight: '700',
        color: Theme.colors.accent,
    },
    actionDivider: {
        width: 1,
        height: 12,
        backgroundColor: Theme.colors.border,
    },
    list: {
        flexGrow: 0,
    },
    group: {
        marginBottom: 6,
    },
    groupHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Theme.spacing.sm,
        paddingVertical: 10,
    },
    groupIcon: { fontSize: 16 },
    groupTitle: {
        flex: 1,
        fontSize: 12,
        fontWeight: '700',
        color: Theme.colors.textMuted,
        letterSpacing: 0.8,
    },
    groupCount: {
        fontSize: 12,
        fontWeight: '700',
        color: Theme.colors.textMuted,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 13,
        borderBottomWidth: 1,
        borderBottomColor: Theme.colors.borderSubtle,
    },
    rowName: {
        flex: 1,
        fontSize: 15,
        fontWeight: '600',
        color: Theme.colors.textPrimary,
    },
    rowNameSelected: {
        color: Theme.colors.primaryDark,
    },
    rowDays: {
        fontSize: 12,
        color: Theme.colors.textMuted,
        fontStyle: 'italic',
    },
    noResult: {
        paddingVertical: Theme.spacing.xxl,
        textAlign: 'center',
        fontSize: 14,
        color: Theme.colors.textMuted,
    },
    footer: {
        flexDirection: 'row',
        gap: Theme.spacing.md,
        paddingTop: 14,
        paddingBottom: Theme.spacing.xxl,
    },
    cancelBtn: {
        flex: 1,
        paddingVertical: 15,
        borderRadius: Theme.radius.md,
        backgroundColor: Theme.colors.surfaceMuted,
        alignItems: 'center',
    },
    cancelText: {
        fontSize: 15,
        fontWeight: '700',
        color: Theme.colors.textSecondary,
    },
    generateBtn: {
        flex: 1.6,
        paddingVertical: 15,
        borderRadius: Theme.radius.md,
        backgroundColor: Theme.colors.primaryDark,
        alignItems: 'center',
    },
    generateBtnDisabled: {
        opacity: 0.45,
    },
    generateText: {
        fontSize: 15,
        fontWeight: '700',
        color: Theme.colors.textOnPrimary,
    },
});
