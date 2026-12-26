import { IconSymbol } from '@/components/ui/icon-symbol';
import { IngredientPicker, PickerItem } from '@/components/ui/ingredient-picker';
import { showToast } from '@/components/ui/toast';
import { Theme } from '@/constants/theme';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { getInventoryItems } from '../../src/services/localStore';
import { generateRecipes, RecipeSuggestion } from '../../src/services/aiService';

export default function RecipesScreen() {
    const router = useRouter();
    const { t } = useTranslation();
    const [ingredientItems, setIngredientItems] = useState<PickerItem[]>([]);
    const [selectedIngredients, setSelectedIngredients] = useState<string[]>([]);
    const [pickerVisible, setPickerVisible] = useState(false);
    const [recipes, setRecipes] = useState<RecipeSuggestion[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    const loadIngredients = useCallback(async () => {
        try {
            const inventory = await getInventoryItems();
            const now = new Date();

            // Ambil bahan aktif, unik per nama (pertahankan item pertama)
            const unique = new Map<string, PickerItem>();
            inventory
                .filter(item => item.status === 'active')
                .forEach(item => {
                    if (unique.has(item.itemName)) return;
                    const diffMs = item.expiredDate.getTime() - now.getTime();
                    unique.set(item.itemName, {
                        name: item.itemName,
                        category: item.category,
                        daysLeft: Math.ceil(diffMs / (1000 * 60 * 60 * 24)),
                    });
                });

            const items = Array.from(unique.values());
            setIngredientItems(items);
        } catch (error) {
            console.error('Gagal memuat bahan:', error);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadIngredients();
        }, [loadIngredients])
    );

    const toggleIngredient = (name: string) => {
        setSelectedIngredients(prev =>
            prev.includes(name)
                ? prev.filter(i => i !== name)
                : [...prev, name]
        );
    };

    const handleSelectAll = () => {
        setSelectedIngredients(ingredientItems.map(it => it.name));
    };

    const handleClearAll = () => {
        setSelectedIngredients([]);
    };

    const handleGenerateRecipes = async () => {
        setPickerVisible(false);

        if (selectedIngredients.length === 0) {
            showToast('error', t('recipes.alertMessage'));
            return;
        }

        setIsLoading(true);
        setRecipes([]); // Reset current list
        try {
            const results = await generateRecipes(selectedIngredients);
            setRecipes(results);
        } catch (error: any) {
            showToast('error', error.message || t('recipes.errorMessage'));
        } finally {
            setIsLoading(false);
        }
    };

    const openRecipeDetail = (recipe: RecipeSuggestion) => {
        router.push({ pathname: '/recipe-detail', params: { recipe: JSON.stringify(recipe) } });
    };

    // Subtitle kartu masuk: netral bila belum ada pilihan / semua terpilih,
    // tampilkan jumlah terpilih hanya saat sebagian (1..total-1)
    const noneOrAll = selectedIngredients.length === 0 || selectedIngredients.length === ingredientItems.length;
    const entrySubtitle = ingredientItems.length === 0
        ? t('recipes.subtitleEmpty')
        : noneOrAll
            ? t('recipes.pickerEntrySubtitle', { count: ingredientItems.length })
            : t('recipes.selectedCount', { count: selectedIngredients.length, total: ingredientItems.length });

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View style={styles.headerTop}>
                    <Text style={styles.headerTitle}>{t('recipes.title')}</Text>
                    <IconSymbol name="sparkles" size={22} color={Theme.colors.accent} />
                </View>
                <Text style={styles.headerSubtitle}>
                    {ingredientItems.length > 0
                        ? t('recipes.subtitleCount', { count: ingredientItems.length })
                        : t('recipes.subtitleEmpty')}
                </Text>
            </View>

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* Satu-satunya pintu: pilih bahan (membuka sheet) */}
                {isLoading ? (
                    <View style={styles.loadingCard}>
                        <ActivityIndicator size="large" color={Theme.colors.accent} />
                        <Text style={styles.loadingText}>{t('recipes.generating')}</Text>
                    </View>
                ) : ingredientItems.length > 0 && (
                    <TouchableOpacity
                        style={styles.entryCard}
                        onPress={() => setPickerVisible(true)}
                        activeOpacity={0.75}
                    >
                        <View style={styles.entryIcon}>
                            <IconSymbol name="refrigerator" size={22} color={Theme.colors.accent} />
                        </View>
                        <View style={styles.entryTextWrap}>
                            <Text style={styles.entryTitle}>{t('recipes.chooseIngredients')}</Text>
                            <Text style={styles.entrySubtitle}>{entrySubtitle}</Text>
                        </View>
                        <IconSymbol name="chevron.right" size={20} color={Theme.colors.textMuted} />
                    </TouchableOpacity>
                )}

                {ingredientItems.length === 0 && (
                    <View style={styles.emptyIngredients}>
                        <View style={styles.emptyIconCircle}>
                            <IconSymbol name="refrigerator" size={38} color={Theme.colors.textMuted} />
                        </View>
                        <Text style={styles.emptyText}>{t('recipes.subtitleEmpty')}</Text>
                    </View>
                )}

                {/* Recipes List */}
                <View style={styles.recipeList}>
                    {recipes.map((recipe) => (
                        <TouchableOpacity
                            key={recipe.id}
                            style={styles.recipeCard}
                            onPress={() => openRecipeDetail(recipe)}
                            activeOpacity={0.9}
                        >
                            <View style={styles.recipeHeader}>
                                <Text style={styles.recipeTitle}>{recipe.title}</Text>
                                <Text style={styles.recipeDesc} numberOfLines={2}>{recipe.description}</Text>
                                <View style={styles.metaRow}>
                                    <View style={styles.metaBadge}>
                                        <IconSymbol name="clock.fill" size={12} color={Theme.colors.textSecondary} />
                                        <Text style={styles.metaText}>{recipe.prepTime}</Text>
                                    </View>
                                    <View style={[styles.metaBadge, { backgroundColor: Theme.colors.warningBg }]}>
                                        <Text style={[styles.metaText, { color: Theme.colors.warning }]}>{t('recipes.difficulty', { difficulty: recipe.difficulty })}</Text>
                                    </View>
                                    <View style={[styles.metaBadge, { backgroundColor: Theme.colors.dangerBg }]}>
                                        <Text style={[styles.metaText, { color: Theme.colors.danger }]}>🔥 {recipe.calories}</Text>
                                    </View>
                                </View>
                            </View>
                            <View style={styles.viewRecipeBtn}>
                                <Text style={styles.viewRecipeText}>{t('recipes.openDetails')}</Text>
                                <IconSymbol name="chevron.right" size={16} color={Theme.colors.accent} />
                            </View>
                        </TouchableOpacity>
                    ))}
                </View>

                {recipes.length === 0 && !isLoading && (
                    <Text style={styles.hintText}>
                        {ingredientItems.length > 0 ? t('recipes.empty') : t('recipes.subtitleEmpty')}
                    </Text>
                )}
            </ScrollView>

            {/* Bottom-sheet picker bahan */}
            <IngredientPicker
                visible={pickerVisible}
                items={ingredientItems}
                selected={selectedIngredients}
                onToggle={toggleIngredient}
                onSelectAll={handleSelectAll}
                onClear={handleClearAll}
                onGenerate={handleGenerateRecipes}
                onClose={() => setPickerVisible(false)}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Theme.colors.bg },
    header: { paddingTop: 56, paddingHorizontal: Theme.spacing.xl, paddingBottom: Theme.spacing.xl, backgroundColor: Theme.colors.surface, borderBottomWidth: 1, borderColor: Theme.colors.border },
    headerTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
    headerTitle: { ...Theme.typography.title, color: Theme.colors.textPrimary },
    headerSubtitle: { ...Theme.typography.bodySmall, color: Theme.colors.textSecondary, maxWidth: '92%' },

    content: { padding: Theme.spacing.xl, paddingBottom: 120 },

    entryCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        backgroundColor: Theme.colors.surface,
        borderRadius: Theme.radius.lg,
        padding: 18,
        borderWidth: 1,
        borderColor: Theme.colors.border,
        ...Theme.shadows.card,
    },
    entryIcon: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: Theme.colors.accentSoft,
        justifyContent: 'center',
        alignItems: 'center',
    },
    entryTextWrap: { flex: 1 },
    entryTitle: { ...Theme.typography.cardTitle, color: Theme.colors.textPrimary },
    entrySubtitle: { ...Theme.typography.bodySmall, color: Theme.colors.textSecondary, marginTop: 2 },

    emptyIngredients: { alignItems: 'center', paddingVertical: 40, paddingHorizontal: Theme.spacing.xl },
    emptyIconCircle: { width: 76, height: 76, borderRadius: 38, backgroundColor: Theme.colors.surfaceMuted, justifyContent: 'center', alignItems: 'center', marginBottom: Theme.spacing.lg },
    emptyText: { color: Theme.colors.textSecondary, fontSize: 14, textAlign: 'center', lineHeight: 21 },

    recipeList: { gap: Theme.spacing.lg, marginTop: Theme.spacing.xxl },
    recipeCard: { backgroundColor: Theme.colors.surface, borderRadius: Theme.radius.lg, padding: Theme.spacing.xl, borderWidth: 1, borderColor: Theme.colors.border, ...Theme.shadows.card },
    recipeHeader: { marginBottom: Theme.spacing.md },
    recipeTitle: { fontSize: 19, fontWeight: '800', color: Theme.colors.textPrimary, marginBottom: 6 },
    recipeDesc: { ...Theme.typography.bodySmall, color: Theme.colors.textSecondary, lineHeight: 21, marginBottom: 14 },
    metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Theme.spacing.sm },
    metaBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: Theme.colors.surfaceMuted, paddingHorizontal: 10, paddingVertical: 5, borderRadius: Theme.radius.sm, gap: 5 },
    metaText: { fontSize: 12, color: Theme.colors.textSecondary, fontWeight: '700' },
    viewRecipeBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderTopWidth: 1, borderColor: Theme.colors.borderSubtle, paddingTop: 14, marginTop: 4 },
    viewRecipeText: { fontSize: 14, fontWeight: '700', color: Theme.colors.accent },

    hintText: { color: Theme.colors.textMuted, fontSize: 13, textAlign: 'center', lineHeight: 20, marginTop: 28, paddingHorizontal: Theme.spacing.lg },

    loadingCard: {
        alignItems: 'center',
        backgroundColor: Theme.colors.surface,
        borderRadius: Theme.radius.lg,
        paddingVertical: 40,
        borderWidth: 1,
        borderColor: Theme.colors.border,
        ...Theme.shadows.card,
    },
    loadingText: {
        fontSize: 15,
        fontWeight: '600',
        color: Theme.colors.textSecondary,
        marginTop: Theme.spacing.lg,
    },
});
