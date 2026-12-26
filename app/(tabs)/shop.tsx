import { IconSymbol } from '@/components/ui/icon-symbol';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { showToast } from '@/components/ui/toast';
import { Theme } from '@/constants/theme';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { ShopItem, deleteInventoryItem, getInventoryItems, getShoppingList, saveShoppingList } from '../../src/services/localStore';


export default function ShopScreen() {
    const { t, i18n } = useTranslation();
    const [newItemText, setNewItemText] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [confirmVisible, setConfirmVisible] = useState(false);
    const [confirmMessage, setConfirmMessage] = useState('');

    // Smart suggestions (could be dynamic later)
    const suggestions = i18n.language.startsWith('id')
        ? ['Susu UHT', 'Telur', 'Roti Tawar', 'Keju', 'Yogurt']
        : ['Milk', 'Eggs', 'White Bread', 'Cheese', 'Yogurt'];

    // Auto-detected from fridge (low stock / expiring)
    const [fridgeItems, setFridgeItems] = useState<ShopItem[]>([]);

    // Personal list
    const [personalItems, setPersonalItems] = useState<ShopItem[]>([]);

    // Muat ulang setiap kali tab mendapat fokus: bahan hampir kedaluwarsa (≤2 hari) + list pribadi
    const loadData = useCallback(async () => {
        try {
            const [inventory, savedList] = await Promise.all([getInventoryItems(), getShoppingList()]);

            const today = new Date();
            today.setHours(0, 0, 0, 0);

            const expiring: ShopItem[] = [];
            inventory.forEach(item => {
                if (item.status !== 'active') return;
                const expDate = new Date(item.expiredDate);
                expDate.setHours(0, 0, 0, 0);
                const diffDays = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

                if (diffDays <= 2) {
                    expiring.push({
                        id: `fridge-${item.id}`,
                        text: item.itemName,
                        subtitle: diffDays <= 0 ? t('shop.alreadyExpired') : t('shop.daysLeft', { count: diffDays }),
                        amount: item.quantity || '1',
                        checked: false,
                        section: 'fridge'
                    });
                }
            });
            setFridgeItems(expiring);
            setPersonalItems(savedList);
        } catch (error) {
            console.error('Gagal memuat shopping list:', error);
        }
    }, [t]);

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [loadData])
    );

    const persistPersonal = (next: ShopItem[]) => {
        setPersonalItems(next);
        saveShoppingList(next).catch(err => console.error('Gagal menyimpan list:', err));
    };

    const addFromSuggestion = (text: string) => {
        if (personalItems.some(item => item.text === text)) return;
        persistPersonal([{
            id: `personal-${Date.now()}`,
            text,
            checked: false,
            section: 'personal'
        }, ...personalItems]);
    };

    const addPersonalItem = () => {
        if (!newItemText.trim()) return;
        persistPersonal([{
            id: `personal-${Date.now()}`,
            text: newItemText.trim(),
            checked: false,
            section: 'personal'
        }, ...personalItems]);
        setNewItemText('');
    };

    const toggleItem = (id: string, section: 'fridge' | 'personal') => {
        if (section === 'fridge') {
            setFridgeItems(prev => prev.map(item =>
                item.id === id ? { ...item, checked: !item.checked } : item
            ));
        } else {
            persistPersonal(personalItems.map(item =>
                item.id === id ? { ...item, checked: !item.checked } : item
            ));
        }
    };

    const deletePersonalItem = (id: string) => {
        persistPersonal(personalItems.filter(item => item.id !== id));
    };

    const handleMarkAsPurchased = () => {
        const checkedFridgeItems = fridgeItems.filter(i => i.checked);
        const checkedPersonalItems = personalItems.filter(i => i.checked);
        const totalChecked = checkedFridgeItems.length + checkedPersonalItems.length;

        if (totalChecked === 0) {
            showToast('info', t('shop.purchaseFirst'));
            return;
        }

        const confirmMsg = t('shop.confirm', { count: totalChecked })
            + (checkedFridgeItems.length > 0 ? '\n\n' + t('shop.confirmFridge', { count: checkedFridgeItems.length }) : '');

        setConfirmMessage(confirmMsg);
        setConfirmVisible(true);
    };

    const confirmPurchase = async () => {
        setConfirmVisible(false);

        const checkedFridgeItems = fridgeItems.filter(i => i.checked);
        const checkedPersonalItems = personalItems.filter(i => i.checked);
        const totalChecked = checkedFridgeItems.length + checkedPersonalItems.length;

        setIsProcessing(true);
        try {
            // Delete checked fridge items dari inventory lokal
            for (const item of checkedFridgeItems) {
                const inventoryId = item.id.replace('fridge-', '');
                try {
                    await deleteInventoryItem(inventoryId);
                } catch {
                    console.warn('Could not delete:', inventoryId);
                }
            }

            // Remove checked personal items from list
            persistPersonal(personalItems.filter(i => !i.checked));

            showToast('success', t('shop.successMessage', { count: totalChecked }).replace(/^✅\s*/, ''));
        } catch (error) {
            console.error('Error marking as purchased:', error);
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>{t('shop.title')}</Text>
                <Text style={styles.headerSubtitle}>{t('shop.subtitle')}</Text>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* Search/Add Input */}
                <View style={styles.inputContainer}>
                    <View style={styles.inputWrapper}>
                        <IconSymbol name="plus" size={20} color={Theme.colors.textMuted} />
                        <TextInput
                            style={styles.input}
                            placeholder={t('shop.addPlaceholder')}
                            placeholderTextColor={Theme.colors.textMuted}
                            value={newItemText}
                            onChangeText={setNewItemText}
                            onSubmitEditing={addPersonalItem}
                        />
                    </View>
                </View>

                {/* Smart Suggestions */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionLabel}>{t('shop.quickSuggestions')}</Text>
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.suggestionsRow}>
                        {suggestions.map((s, idx) => (
                            <TouchableOpacity key={idx} style={styles.suggestionPill} onPress={() => addFromSuggestion(s)}>
                                <IconSymbol name="plus" size={14} color={Theme.colors.primaryDark} />
                                <Text style={styles.suggestionText}>{s}</Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </View>

                {/* Auto-Added from Fridge */}
                {fridgeItems.length > 0 && (
                    <View style={styles.section}>
                        <View style={styles.sectionHeaderRow}>
                            <IconSymbol name="refrigerator" size={18} color={Theme.colors.primary} />
                            <Text style={styles.sectionLabel}>{t('shop.needToRebuy')}</Text>
                        </View>
                        <Text style={styles.sectionHint}>{t('shop.rebuyHint')}</Text>
                        <View style={styles.listCard}>
                            {fridgeItems.map((item, idx) => (
                                <TouchableOpacity
                                    key={item.id}
                                    style={[
                                        styles.listItem,
                                        idx === fridgeItems.length - 1 && styles.listItemLast,
                                        item.checked && styles.listItemChecked,
                                    ]}
                                    onPress={() => toggleItem(item.id, 'fridge')}
                                    activeOpacity={0.7}
                                >
                                    <IconSymbol
                                        name={item.checked ? "checkmark.circle.fill" : "checkmark.circle"}
                                        size={22}
                                        color={item.checked ? Theme.colors.success : Theme.colors.borderStrong}
                                    />
                                    <View style={styles.itemContent}>
                                        <Text style={[styles.itemName, item.checked && styles.textChecked]}>{item.text}</Text>
                                        <Text style={styles.itemSubtitle}>{item.subtitle}</Text>
                                    </View>
                                    <Text style={styles.itemAmount}>{item.amount}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                )}

                {/* Personal List */}
                <View style={styles.section}>
                    <View style={styles.sectionHeaderRow}>
                        <IconSymbol name="pencil" size={18} color={Theme.colors.textSecondary} />
                        <Text style={styles.sectionLabel}>{t('shop.personalList')}</Text>
                    </View>
                    <View style={styles.listCard}>
                        {personalItems.length === 0 ? (
                            <View style={styles.emptyPersonal}>
                                <Text style={styles.emptyText}>{t('shop.personalEmpty')}</Text>
                            </View>
                        ) : (
                            personalItems.map((item, idx) => (
                                <TouchableOpacity
                                    key={item.id}
                                    style={[
                                        styles.listItem,
                                        idx === personalItems.length - 1 && styles.listItemLast,
                                        item.checked && styles.listItemChecked,
                                    ]}
                                    onPress={() => toggleItem(item.id, 'personal')}
                                    activeOpacity={0.7}
                                >
                                    <IconSymbol
                                        name={item.checked ? "checkmark.circle.fill" : "checkmark.circle"}
                                        size={22}
                                        color={item.checked ? Theme.colors.success : Theme.colors.borderStrong}
                                    />
                                    <View style={styles.itemContent}>
                                        <Text style={[styles.itemName, item.checked && styles.textChecked]}>{item.text}</Text>
                                    </View>
                                    <TouchableOpacity onPress={() => deletePersonalItem(item.id)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                                        <IconSymbol name="xmark" size={18} color={Theme.colors.danger} />
                                    </TouchableOpacity>
                                </TouchableOpacity>
                            ))
                        )}
                    </View>
                </View>

                <View style={{ height: 140 }} />
            </ScrollView>

            {/* Bottom Action */}
            <View style={styles.fabContainer}>
                <TouchableOpacity
                    style={[styles.fabButton, isProcessing && { opacity: 0.7 }]}
                    onPress={handleMarkAsPurchased}
                    disabled={isProcessing}
                    activeOpacity={0.85}
                >
                    {isProcessing ? (
                        <ActivityIndicator color={Theme.colors.textOnPrimary} />
                    ) : (
                        <>
                            <IconSymbol name="checkmark.circle.fill" size={20} color={Theme.colors.textOnPrimary} />
                            <Text style={styles.fabText}>{t('shop.markAsPurchased')}</Text>
                        </>
                    )}
                </TouchableOpacity>
                <Text style={styles.fabHint}>{t('shop.fabHint')}</Text>
            </View>

            {/* Konfirmasi pembelian */}
            <ConfirmModal
                visible={confirmVisible}
                title={t('shop.confirmTitle')}
                message={confirmMessage}
                confirmText={t('shop.confirmBuy')}
                type="info"
                onConfirm={confirmPurchase}
                onCancel={() => setConfirmVisible(false)}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Theme.colors.bg },
    header: { paddingTop: 56, paddingHorizontal: Theme.spacing.xl, paddingBottom: Theme.spacing.lg, backgroundColor: Theme.colors.surface, borderBottomWidth: 1, borderColor: Theme.colors.border },
    headerTitle: { ...Theme.typography.title, color: Theme.colors.textPrimary },
    headerSubtitle: { ...Theme.typography.bodySmall, color: Theme.colors.textSecondary, marginTop: 4 },

    scrollContent: { paddingBottom: 20 },

    inputContainer: { padding: Theme.spacing.lg, backgroundColor: Theme.colors.surface, borderBottomWidth: 1, borderColor: Theme.colors.border },
    inputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: Theme.colors.surfaceMuted, borderRadius: Theme.radius.md, paddingHorizontal: 14, height: 48 },
    input: { flex: 1, marginLeft: 10, fontSize: 15, color: Theme.colors.textPrimary },

    section: { paddingHorizontal: Theme.spacing.xl, paddingTop: Theme.spacing.xl },
    sectionHeader: { marginBottom: 10 },
    sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.sm, marginBottom: 4 },
    sectionLabel: { ...Theme.typography.label, color: Theme.colors.textSecondary },
    sectionHint: { ...Theme.typography.caption, color: Theme.colors.textMuted, marginBottom: 10 },

    suggestionsRow: { flexDirection: 'row', gap: Theme.spacing.sm, paddingBottom: 4 },
    suggestionPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Theme.colors.primarySoft, borderWidth: 1, borderColor: Theme.colors.borderSage, paddingHorizontal: 14, paddingVertical: 8, borderRadius: Theme.radius.pill },
    suggestionText: { fontSize: 14, fontWeight: '600', color: Theme.colors.primaryDark },

    listCard: { backgroundColor: Theme.colors.surface, borderRadius: Theme.radius.lg, borderWidth: 1, borderColor: Theme.colors.border, paddingHorizontal: Theme.spacing.lg, ...Theme.shadows.card },
    listItem: { flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md, paddingVertical: 14, borderBottomWidth: 1, borderColor: Theme.colors.borderSubtle },
    listItemLast: { borderBottomWidth: 0 },
    listItemChecked: { opacity: 0.55 },
    itemContent: { flex: 1 },
    itemName: { fontSize: 15, fontWeight: '600', color: Theme.colors.textPrimary },
    itemSubtitle: { fontSize: 12, color: Theme.colors.warning, fontStyle: 'italic', marginTop: 2 },
    itemAmount: { fontSize: 13, color: Theme.colors.textMuted, fontWeight: '600' },
    textChecked: { textDecorationLine: 'line-through', color: Theme.colors.textMuted },

    emptyPersonal: { paddingVertical: Theme.spacing.xl, alignItems: 'center' },
    emptyText: { ...Theme.typography.bodySmall, color: Theme.colors.textMuted, textAlign: 'center' },

    fabContainer: { position: 'absolute', bottom: Platform.OS === 'web' ? 82 : 0, left: 0, right: 0, paddingHorizontal: Theme.spacing.xl, paddingBottom: Theme.spacing.lg, paddingTop: Theme.spacing.md, backgroundColor: Theme.colors.bg, borderTopWidth: 1, borderTopColor: Theme.colors.border },
    fabButton: { flexDirection: 'row', backgroundColor: Theme.colors.primaryDark, paddingVertical: 15, paddingHorizontal: 24, borderRadius: Theme.radius.md, justifyContent: 'center', alignItems: 'center', gap: 8, ...Theme.shadows.successCta },
    fabText: { fontSize: 15, fontWeight: '700', color: Theme.colors.textOnPrimary },
    fabHint: { textAlign: 'center', fontSize: 11, color: Theme.colors.textMuted, marginTop: 8 },
});
