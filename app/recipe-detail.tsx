import { IconSymbol } from '@/components/ui/icon-symbol';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { showToast } from '@/components/ui/toast';
import { Theme } from '@/constants/theme';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { deleteInventoryItem, getInventoryItems } from '../src/services/localStore';
import { RecipeSuggestion } from '../src/services/aiService';

export default function RecipeDetailScreen() {
    const router = useRouter();
    const { t } = useTranslation();
    const params = useLocalSearchParams();

    const [recipe, setRecipe] = useState<RecipeSuggestion | null>(null);
    const [checkedFridge, setCheckedFridge] = useState<Set<number>>(new Set());
    const [checkedPantry, setCheckedPantry] = useState<Set<number>>(new Set());
    const [isFinishing, setIsFinishing] = useState(false);
    const [confirmVisible, setConfirmVisible] = useState(false);
    const [confirmMessage, setConfirmMessage] = useState('');

    useEffect(() => {
        try {
            const recipeData = JSON.parse(params.recipe as string) as RecipeSuggestion;
            setRecipe(recipeData);
        } catch (e) {
            console.error('Failed to parse recipe data:', e);
        }
    }, [params.recipe]);

    const toggleFridgeCheck = (idx: number) => {
        setCheckedFridge(prev => {
            const next = new Set(prev);
            if (next.has(idx)) next.delete(idx);
            else next.add(idx);
            return next;
        });
    };

    const togglePantryCheck = (idx: number) => {
        setCheckedPantry(prev => {
            const next = new Set(prev);
            if (next.has(idx)) next.delete(idx);
            else next.add(idx);
            return next;
        });
    };

    const handleFinishCooking = () => {
        if (!recipe) return;

        const selectedItems = recipe.fridgeIngredients
            .filter((_, idx) => checkedFridge.has(idx))
            .map(item => item.name);

        if (selectedItems.length === 0) {
            showToast('error', t('recipeDetail.selectUsed'));
            return;
        }

        setConfirmMessage(t('recipeDetail.confirmMessage', { list: selectedItems.map(n => `• ${n}`).join('\n') }));
        setConfirmVisible(true);
    };

    const confirmFinishCooking = async () => {
        setConfirmVisible(false);
        if (!recipe) return;

        const selectedItems = recipe.fridgeIngredients
            .filter((_, idx) => checkedFridge.has(idx))
            .map(item => item.name);

        setIsFinishing(true);
        try {
            const inventory = await getInventoryItems();
            for (const itemName of selectedItems) {
                const target = inventory.find(it => it.status === 'active' && it.itemName === itemName);
                if (target) {
                    await deleteInventoryItem(target.id);
                }
            }

            showToast('success', t('recipeDetail.doneMessage', { count: selectedItems.length }));
            router.back();
        } catch (error: any) {
            console.error("Error finishing cooking:", error);
            showToast('error', t('recipeDetail.updateFailed'));
        } finally {
            setIsFinishing(false);
        }
    };

    if (!recipe) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={Theme.colors.primary} />
            </View>
        );
    }

    const difficultyColor = recipe.difficulty === 'Easy' ? Theme.colors.success : recipe.difficulty === 'Medium' ? Theme.colors.warning : Theme.colors.danger;
    const difficultyBg = recipe.difficulty === 'Easy' ? Theme.colors.successBg : recipe.difficulty === 'Medium' ? Theme.colors.warningBg : Theme.colors.dangerBg;

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity style={styles.headerBtn} onPress={() => router.back()}>
                    <IconSymbol name="arrow.left" size={22} color={Theme.colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle} numberOfLines={1}>{recipe.title}</Text>
                <View style={styles.headerBtn} />
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent}>

                {/* Title & Meta */}
                <View style={styles.titleSection}>
                    <Text style={styles.recipeTitle}>{recipe.title}</Text>
                    <Text style={styles.recipeDesc}>{recipe.description}</Text>
                    <View style={styles.metaRow}>
                        <View style={styles.metaBadge}>
                            <IconSymbol name="clock.fill" size={15} color={Theme.colors.textSecondary} />
                            <Text style={styles.metaText}>{recipe.prepTime}</Text>
                        </View>
                        <View style={[styles.metaBadge, { backgroundColor: difficultyBg }]}>
                            <Text style={[styles.metaText, { color: difficultyColor }]}>🔥 {recipe.difficulty}</Text>
                        </View>
                        <View style={[styles.metaBadge, { backgroundColor: Theme.colors.accentSoft }]}>
                            <Text style={[styles.metaText, { color: Theme.colors.accent }]}>⚡ {recipe.calories}</Text>
                        </View>
                    </View>
                </View>

                <View style={styles.divider} />

                {/* Fridge Ingredients */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>{t('recipeDetail.fridgeIngredients')}</Text>
                        <View style={styles.countBadge}>
                            <Text style={styles.countText}>{t('recipeDetail.itemCount', { count: recipe.fridgeIngredients.length })}</Text>
                        </View>
                    </View>
                    {recipe.fridgeIngredients.map((item, idx) => (
                        <TouchableOpacity
                            key={idx}
                            style={[styles.fridgeItem, checkedFridge.has(idx) && styles.fridgeItemChecked]}
                            onPress={() => toggleFridgeCheck(idx)}
                            activeOpacity={0.7}
                        >
                            <IconSymbol
                                name={checkedFridge.has(idx) ? "checkmark.circle.fill" : "checkmark.circle"}
                                size={24}
                                color={checkedFridge.has(idx) ? Theme.colors.success : Theme.colors.borderStrong}
                            />
                            <View style={styles.fridgeItemContent}>
                                <Text style={[styles.fridgeItemName, checkedFridge.has(idx) && styles.textChecked]}>{item.name}</Text>
                                <Text style={styles.fridgeItemAmount}>{item.amount}</Text>
                            </View>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Pantry Staples */}
                {recipe.pantryStaples.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitleSmall}>{t('recipeDetail.spicesExtras')}</Text>
                        {recipe.pantryStaples.map((item, idx) => (
                            <TouchableOpacity
                                key={idx}
                                style={styles.pantryItem}
                                onPress={() => togglePantryCheck(idx)}
                                activeOpacity={0.7}
                            >
                                <IconSymbol
                                    name={checkedPantry.has(idx) ? "checkmark.circle.fill" : "checkmark.circle"}
                                    size={20}
                                    color={checkedPantry.has(idx) ? Theme.colors.success : Theme.colors.borderStrong}
                                />
                                <Text style={[styles.pantryText, checkedPantry.has(idx) && styles.textChecked]}>{item}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                )}

                <View style={styles.divider} />

                {/* Instructions */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitleLarge}>{t('recipeDetail.instructions')}</Text>
                    <View style={styles.timeline}>
                        {recipe.instructions.map((step, idx) => (
                            <View key={idx} style={styles.timelineStep}>
                                <View style={styles.timelineLeft}>
                                    <View style={[styles.stepCircle, idx === 0 && styles.stepCircleActive]}>
                                        <Text style={[styles.stepNum, idx === 0 && styles.stepNumActive]}>{idx + 1}</Text>
                                    </View>
                                    {idx < recipe.instructions.length - 1 && <View style={styles.timelineLine} />}
                                </View>
                                <View style={styles.stepContent}>
                                    <Text style={styles.stepText}>{step}</Text>
                                </View>
                            </View>
                        ))}
                    </View>
                </View>

                <View style={{ height: 120 }} />
            </ScrollView>

            {/* Floating Action Button */}
            <View style={styles.fabContainer}>
                <TouchableOpacity
                    style={[styles.fabButton, isFinishing && { opacity: 0.7 }]}
                    onPress={handleFinishCooking}
                    disabled={isFinishing}
                    activeOpacity={0.85}
                >
                    {isFinishing ? (
                        <ActivityIndicator color={Theme.colors.textOnPrimary} />
                    ) : (
                        <>
                            <IconSymbol name="checkmark.circle.fill" size={20} color={Theme.colors.textOnPrimary} />
                            <Text style={styles.fabText}>{t('recipeDetail.doneBtn')}</Text>
                        </>
                    )}
                </TouchableOpacity>
                <Text style={styles.fabHint}>{t('recipeDetail.fabHint')}</Text>
            </View>

            {/* Konfirmasi selesai masak */}
            <ConfirmModal
                visible={confirmVisible}
                title={t('recipeDetail.confirmTitle')}
                message={confirmMessage}
                confirmText={t('recipeDetail.yesDelete')}
                type="danger"
                onConfirm={confirmFinishCooking}
                onCancel={() => setConfirmVisible(false)}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Theme.colors.bg },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Theme.colors.bg },

    // Header
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 50, paddingBottom: 12, paddingHorizontal: Theme.spacing.lg, backgroundColor: Theme.colors.surface, borderBottomWidth: 1, borderColor: Theme.colors.border },
    headerBtn: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
    headerTitle: { fontSize: 15, fontWeight: '700', color: Theme.colors.textPrimary, maxWidth: 220, textAlign: 'center' },

    scrollContent: { paddingBottom: 20 },

    // Title Section
    titleSection: { paddingHorizontal: Theme.spacing.xl, paddingTop: Theme.spacing.xl, paddingBottom: Theme.spacing.lg },
    recipeTitle: { fontSize: 26, fontWeight: '800', color: Theme.colors.textPrimary, marginBottom: 8 },
    recipeDesc: { ...Theme.typography.body, color: Theme.colors.textSecondary, marginBottom: Theme.spacing.lg },
    metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Theme.spacing.sm },
    metaBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Theme.colors.surfaceMuted, paddingHorizontal: 12, paddingVertical: 6, borderRadius: Theme.radius.sm },
    metaText: { fontSize: 13, fontWeight: '600', color: Theme.colors.textSecondary },

    divider: { height: 1, backgroundColor: Theme.colors.border, marginHorizontal: Theme.spacing.xl, marginVertical: 6 },

    // Sections
    section: { paddingHorizontal: Theme.spacing.xl, paddingVertical: Theme.spacing.lg },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Theme.spacing.md },
    sectionTitle: { ...Theme.typography.sectionTitle, color: Theme.colors.textPrimary },
    sectionTitleSmall: { ...Theme.typography.cardTitle, color: Theme.colors.textPrimary, marginBottom: Theme.spacing.md },
    sectionTitleLarge: { fontSize: 20, fontWeight: '800', color: Theme.colors.textPrimary, marginBottom: Theme.spacing.lg },
    countBadge: { backgroundColor: Theme.colors.successBg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: Theme.radius.sm },
    countText: { fontSize: 12, fontWeight: '700', color: Theme.colors.successDark },

    // Fridge Items
    fridgeItem: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, backgroundColor: Theme.colors.surface, borderRadius: Theme.radius.md, marginBottom: 10, borderWidth: 1, borderColor: Theme.colors.border, ...Theme.shadows.card },
    fridgeItemChecked: { opacity: 0.6, backgroundColor: Theme.colors.surfaceMuted },
    fridgeItemContent: { flex: 1 },
    fridgeItemName: { fontSize: 15, fontWeight: '700', color: Theme.colors.textPrimary },
    fridgeItemAmount: { ...Theme.typography.bodySmall, color: Theme.colors.textMuted, marginTop: 2 },

    // Pantry
    pantryItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: Theme.colors.borderSubtle },
    pantryText: { fontSize: 15, color: Theme.colors.textSecondary },

    textChecked: { textDecorationLine: 'line-through', color: Theme.colors.textMuted },

    // Timeline
    timeline: { paddingLeft: 4 },
    timelineStep: { flexDirection: 'row', minHeight: 76 },
    timelineLeft: { width: 36, alignItems: 'center' },
    stepCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: Theme.colors.surface, borderWidth: 1.5, borderColor: Theme.colors.border, justifyContent: 'center', alignItems: 'center', zIndex: 1 },
    stepCircleActive: { backgroundColor: Theme.colors.primaryDark, borderColor: Theme.colors.primaryDark },
    stepNum: { fontSize: 13, fontWeight: '700', color: Theme.colors.textSecondary },
    stepNumActive: { color: Theme.colors.textOnPrimary },
    timelineLine: { flex: 1, width: 2, backgroundColor: Theme.colors.border, marginVertical: 4 },
    stepContent: { flex: 1, paddingLeft: 14, paddingBottom: Theme.spacing.xl },
    stepText: { ...Theme.typography.body, color: Theme.colors.textSecondary, lineHeight: 24 },

    // FAB
    fabContainer: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: Theme.spacing.lg, paddingBottom: Theme.spacing.xl, paddingTop: Theme.spacing.md, backgroundColor: Theme.colors.bg, borderTopWidth: 1, borderTopColor: Theme.colors.border },
    fabButton: { flexDirection: 'row', backgroundColor: Theme.colors.primaryDark, paddingVertical: 15, paddingHorizontal: 24, borderRadius: Theme.radius.md, justifyContent: 'center', alignItems: 'center', gap: 8, ...Theme.shadows.successCta },
    fabText: { fontSize: 15, fontWeight: '700', color: Theme.colors.textOnPrimary },
    fabHint: { textAlign: 'center', fontSize: 11, color: Theme.colors.textMuted, marginTop: 8 },
});
