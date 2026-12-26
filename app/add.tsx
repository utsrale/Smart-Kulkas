import { IconSymbol } from '@/components/ui/icon-symbol';
import { showToast } from '@/components/ui/toast';
import { Theme } from '@/constants/theme';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    ActivityIndicator,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text, TextInput,
    useWindowDimensions,
    View
} from 'react-native';
import { addInventoryItem } from '../src/services/localStore';
import { predictItemDetails } from '../src/services/aiService';
import { CATEGORIES, CATEGORY_KEYS, getDefaultExpDate } from '../src/utils/categoryDefaults';

export default function AddItemScreen() {
    const router = useRouter();
    const { t } = useTranslation();
    const { width } = useWindowDimensions();
    const isLargeScreen = width > 768;

    const [itemName, setItemName] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('');
    const [quantity, setQuantity] = useState<string>('1');
    const [expiredDate, setExpiredDate] = useState<Date | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isAiPredicting, setIsAiPredicting] = useState(false);
    const [aiReason, setAiReason] = useState('');
    const [predictedShelfLife, setPredictedShelfLife] = useState<number | null>(null);

    const handleCategorySelect = (key: string) => {
        setSelectedCategory(key);
        setExpiredDate(getDefaultExpDate(key));
    };

    const formatDate = (date: Date | null) => {
        if (!date) return '-';
        return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    };

    // Format date for HTML date input (YYYY-MM-DD)
    const formatDateForInput = (date: Date | null) => {
        if (!date) return '';
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    };

    // AI Prediction Logic
    useEffect(() => {
        if (itemName.length < 3) return;

        const timer = setTimeout(async () => {
            setIsAiPredicting(true);
            try {
                const result = await predictItemDetails(itemName);
                if (result) {
                    // Only use AI category if it's a valid key
                    const catKey = CATEGORIES[result.categoryKey] ? result.categoryKey : 'lainnya';
                    setSelectedCategory(catKey);
                    const date = new Date();
                    date.setDate(date.getDate() + result.shelfLifeDays);
                    setExpiredDate(date);
                    setAiReason(result.reason || '');
                    setPredictedShelfLife(result.shelfLifeDays);
                }
            } catch (error) {
                console.error("AI Prediction failed:", error);
            } finally {
                setIsAiPredicting(false);
            }
        }, 1000);

        return () => clearTimeout(timer);
    }, [itemName]);

    const handleSubmit = async () => {
        if (!itemName.trim()) {
            showToast('error', t('add.errorName'));
            return;
        }
        if (!selectedCategory) {
            showToast('error', t('add.errorCategory'));
            return;
        }
        if (!expiredDate) {
            showToast('error', t('add.errorExpiry'));
            return;
        }

        setIsLoading(true);

        try {
            // Simpan key kategori (bukan label) agar tampilan bisa ikut bahasa aktif
            await addInventoryItem({
                itemName: itemName.trim(),
                category: selectedCategory,
                quantity: quantity.toString(),
                expiredDate,
            });

            showToast('success', t('add.successMessage', { name: itemName }));
            resetForm();

            if (!isLargeScreen) {
                setTimeout(() => router.back(), 1000);
            }
        } catch (error: any) {
            console.error('[AddItem] ❌ Error adding item:', error);
            showToast('error', t('add.failedMessage'));
        } finally {
            setIsLoading(false);
        }
    };

    const resetForm = () => {
        setItemName('');
        setSelectedCategory('');
        setQuantity('1');
        setExpiredDate(null);
        setAiReason('');
        setPredictedShelfLife(null);
    };

    return (
        <View style={styles.container}>
            {/* Top Bar with Back Button */}
            <View style={styles.topBar}>
                <Pressable style={styles.backBtn} onPress={() => router.back()}>
                    <IconSymbol name="arrow.left" size={22} color={Theme.colors.textPrimary} />
                </Pressable>
            </View>

            <ScrollView 
                contentContainerStyle={styles.scrollContent} 
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                <View style={styles.contentWrapper}>
                    {/* Main Elevated Card */}
                    <View style={styles.mainCard}>
                        <View style={styles.cardHeader}>
                            <Text style={styles.cardHeaderTitle}>{t('add.title')}</Text>
                        </View>
                        
                        <View style={styles.mainCardBody}>
                            <View style={[styles.mainCardFlex, isLargeScreen && styles.rowLayout]}>
                                {/* Left Side: Form */}
                                <View style={[styles.formSection, isLargeScreen && { flex: 1.1 }]}>
                                    <View style={styles.inputGroup}>
                                        <Text style={styles.label}>{t('add.itemName')}</Text>
                                        <TextInput
                                            style={styles.input}
                                            placeholder={t('add.itemNamePlaceholder')}
                                            placeholderTextColor={Theme.colors.textMuted}
                                            value={itemName}
                                            onChangeText={setItemName}
                                        />
                                    </View>

                                    <View style={styles.inputGroup}>
                                        <Text style={styles.label}>{t('add.category')}</Text>
                                        <View style={styles.categoryGrid}>
                                            {CATEGORY_KEYS.map((key) => {
                                                const cat = CATEGORIES[key];
                                                const isSelected = selectedCategory === key;
                                                return (
                                                    <Pressable
                                                        key={key}
                                                        style={[styles.categoryBtn, isSelected && styles.categoryBtnSelected]}
                                                        onPress={() => handleCategorySelect(key)}
                                                    >
                                                        <Text style={styles.categoryBtnIcon}>{cat.icon}</Text>
                                                        <Text style={[styles.categoryBtnLabel, isSelected && styles.categoryBtnLabelSelected]} numberOfLines={1}>
                                                            {t('category.' + key)}
                                                        </Text>
                                                    </Pressable>
                                                );
                                            })}
                                        </View>
                                    </View>

                                    <View style={styles.rowLayout}>
                                        <View style={[styles.inputGroup, { flex: 1.5 }]}>
                                            <Text style={styles.label}>{t('add.expiryDate')}</Text>
                                            {Platform.OS === 'web' ? (
                                                <input
                                                    type="date"
                                                    value={formatDateForInput(expiredDate)}
                                                    onChange={(e) => {
                                                        const val = e.target.value;
                                                        if (val) {
                                                            setExpiredDate(new Date(val + 'T00:00:00'));
                                                        }
                                                    }}
                                                    style={{
                                                        backgroundColor: Theme.colors.surface,
                                                        border: `1.5px solid ${Theme.colors.borderStrong}`,
                                                        borderRadius: Theme.radius.sm,
                                                        paddingLeft: 14,
                                                        paddingRight: 14,
                                                        height: 50,
                                                        fontSize: 15,
                                                        color: Theme.colors.textPrimary,
                                                        fontFamily: 'inherit',
                                                        width: '100%',
                                                        boxSizing: 'border-box' as any,
                                                    }}
                                                />
                                            ) : (
                                                <View style={styles.inputControl}>
                                                    <Text style={styles.inputText}>{formatDate(expiredDate)}</Text>
                                                    <IconSymbol name="calendar" size={20} color={Theme.colors.textMuted} />
                                                </View>
                                            )}
                                        </View>
                                        <View style={[styles.inputGroup, { flex: 1 }]}>
                                            <Text style={styles.label}>{t('add.quantity')}</Text>
                                            <View style={styles.stepperControl}>
                                                <Pressable style={styles.stepBtn} onPress={() => setQuantity(String(Math.max(1, (parseInt(quantity) || 1) - 1)))}>
                                                    <Text style={styles.stepBtnText}>−</Text>
                                                </Pressable>
                                                {Platform.OS === 'web' ? (
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        value={quantity}
                                                        onChange={(e) => setQuantity(e.target.value)}
                                                        onBlur={() => { if (!quantity || parseInt(quantity) < 1) setQuantity('1'); }}
                                                        style={{
                                                            flex: 1,
                                                            textAlign: 'center',
                                                            fontSize: 16,
                                                            fontWeight: 700,
                                                            color: Theme.colors.textPrimary,
                                                            border: 'none',
                                                            outline: 'none',
                                                            background: 'transparent',
                                                            width: '100%',
                                                            height: '100%',
                                                            fontFamily: 'inherit',
                                                            MozAppearance: 'textfield' as any,
                                                        }}
                                                    />
                                                ) : (
                                                    <TextInput
                                                        style={styles.stepperInput}
                                                        value={quantity}
                                                        onChangeText={setQuantity}
                                                        onBlur={() => { if (!quantity || parseInt(quantity) < 1) setQuantity('1'); }}
                                                        keyboardType="numeric"
                                                    />
                                                )}
                                                <Pressable style={styles.stepBtn} onPress={() => setQuantity(String((parseInt(quantity) || 0) + 1))}>
                                                    <Text style={styles.stepBtnText}>+</Text>
                                                </Pressable>
                                            </View>
                                        </View>
                                    </View>
                                </View>

                                {/* Right Side: Storage Guide (AI Insight) */}
                                <View style={[styles.guideSection, isLargeScreen && { flex: 0.9 }]}>
                                    <View style={styles.guideBanner}>
                                        <Text style={styles.guideBannerText}>{t('add.storageGuide')}</Text>
                                    </View>
                                    <View style={styles.guideContent}>
                                        {isAiPredicting ? (
                                            <View style={styles.guideLoading}>
                                                <ActivityIndicator size="small" color={Theme.colors.success} />
                                                <Text style={styles.guideLoadingText}>{t('add.analyzing')}</Text>
                                            </View>
                                        ) : itemName.length >= 2 ? (
                                            <View>
                                                <Text style={styles.guideText}>
                                                    {t('add.guideFor')} <Text style={{fontWeight: '700', color: Theme.colors.textPrimary}}>&quot;{selectedCategory ? t('category.' + selectedCategory) : itemName}&quot;</Text>:
                                                </Text>
                                                <Text style={styles.guideText}>
                                                    {aiReason || t('add.guideDefault')}
                                                </Text>
                                                {predictedShelfLife && (
                                                    <View style={styles.shelfLifeBadge}>
                                                        <IconSymbol name="clock.arrow.circlepath" size={16} color={Theme.colors.successDark} />
                                                        <Text style={styles.shelfLifeText}>{t('add.estimated', { days: predictedShelfLife })}</Text>
                                                    </View>
                                                )}
                                            </View>
                                        ) : (
                                            <Text style={styles.guidePlaceholder}>
                                                {t('add.guidePlaceholder')}
                                            </Text>
                                        )}
                                    </View>
                                </View>
                            </View>

                            {/* Footer Submit Button */}
                            <Pressable 
                                style={[styles.submitBtn, isLoading && { opacity: 0.8 }]} 
                                onPress={handleSubmit}
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <Text style={styles.submitBtnText}>{t('add.submit')}</Text>
                                )}
                            </Pressable>
                        </View>
                    </View>
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Theme.colors.bg },
    topBar: { paddingHorizontal: Theme.spacing.xl, paddingTop: Platform.OS === 'ios' ? 60 : 24, paddingBottom: Theme.spacing.md },
    backBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: Theme.colors.surface, borderWidth: 1, borderColor: Theme.colors.border, justifyContent: 'center', alignItems: 'center', ...Theme.shadows.card },

    scrollContent: { paddingBottom: 80 },
    contentWrapper: { alignItems: 'center', paddingHorizontal: Theme.spacing.xl },

    mainCard: { width: '100%', maxWidth: 1040, backgroundColor: Theme.colors.surface, borderRadius: Theme.radius.lg, borderWidth: 1, borderColor: Theme.colors.border, overflow: 'hidden', ...Theme.shadows.elevated, marginTop: 8 },
    cardHeader: { backgroundColor: Theme.colors.primaryDark, paddingVertical: 18, alignItems: 'center' },
    cardHeaderTitle: { color: Theme.colors.textOnPrimary, fontSize: 19, fontWeight: '700', letterSpacing: 0.2 },

    mainCardBody: { padding: Theme.spacing.xl },
    mainCardFlex: { gap: Theme.spacing.xl },
    rowLayout: { flexDirection: 'row', gap: Theme.spacing.lg },
    formSection: { gap: Theme.spacing.lg },
    guideSection: { backgroundColor: Theme.colors.surfaceGreen, borderRadius: Theme.radius.md, borderWidth: 1, borderColor: Theme.colors.successBorder, minHeight: 168, overflow: 'hidden' },

    inputGroup: { gap: Theme.spacing.sm },
    label: { ...Theme.typography.label, color: Theme.colors.textSecondary },
    input: { backgroundColor: Theme.colors.surface, borderWidth: 1.5, borderColor: Theme.colors.borderStrong, borderRadius: Theme.radius.sm, paddingHorizontal: 14, height: 50, fontSize: 15, color: Theme.colors.textPrimary },
    inputControl: { flexDirection: 'row', alignItems: 'center', backgroundColor: Theme.colors.surface, borderWidth: 1.5, borderColor: Theme.colors.borderStrong, borderRadius: Theme.radius.sm, paddingHorizontal: 14, height: 50 },
    inputText: { flex: 1, fontSize: 15, color: Theme.colors.textPrimary },

    categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Theme.spacing.sm },
    categoryBtn: { flexDirection: 'row', alignItems: 'center', width: '48%', backgroundColor: Theme.colors.surface, borderWidth: 1.5, borderColor: Theme.colors.border, borderRadius: Theme.radius.sm, padding: 10, gap: Theme.spacing.sm },
    categoryBtnSelected: { backgroundColor: Theme.colors.primarySoft, borderColor: Theme.colors.primaryDark, borderWidth: 1.5 },
    categoryBtnIcon: { fontSize: 19 },
    categoryBtnLabel: { fontSize: 13, fontWeight: '600', color: Theme.colors.textSecondary, flexShrink: 1 },
    categoryBtnLabelSelected: { color: Theme.colors.primaryDark, fontWeight: '700' },

    stepperControl: { flexDirection: 'row', alignItems: 'center', backgroundColor: Theme.colors.surface, borderWidth: 1.5, borderColor: Theme.colors.borderStrong, borderRadius: Theme.radius.sm, height: 50, overflow: 'hidden' },
    stepBtn: { width: 42, height: '100%', justifyContent: 'center', alignItems: 'center', backgroundColor: Theme.colors.surfaceMuted },
    stepBtnText: { fontSize: 20, fontWeight: '600', color: Theme.colors.textPrimary },
    stepperInput: { flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '700', color: Theme.colors.textPrimary },

    guideBanner: { backgroundColor: Theme.colors.successBg, paddingVertical: 10, paddingHorizontal: Theme.spacing.lg, borderBottomWidth: 1, borderColor: Theme.colors.successBorder },
    guideBannerText: { color: Theme.colors.successDark, fontSize: 13, fontWeight: '700' },
    guideContent: { padding: Theme.spacing.lg, gap: 10 },
    guideText: { ...Theme.typography.bodySmall, color: Theme.colors.textSecondary, lineHeight: 21 },
    guidePlaceholder: { ...Theme.typography.bodySmall, color: Theme.colors.textMuted, fontStyle: 'italic' },
    guideLoading: { alignItems: 'center', paddingVertical: Theme.spacing.xl, gap: 10 },
    guideLoadingText: { ...Theme.typography.bodySmall, color: Theme.colors.textSecondary },

    shelfLifeBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: Theme.colors.successBg, borderWidth: 1, borderColor: Theme.colors.successBorder, paddingHorizontal: 12, paddingVertical: 6, borderRadius: Theme.radius.pill, alignSelf: 'flex-start', gap: 6, marginTop: 4 },
    shelfLifeText: { fontSize: 13, fontWeight: '700', color: Theme.colors.successDark },

    submitBtn: { backgroundColor: Theme.colors.primaryDark, height: 54, borderRadius: Theme.radius.md, justifyContent: 'center', alignItems: 'center', marginTop: Theme.spacing.lg, ...Theme.shadows.fab, cursor: 'pointer' as any },
    submitBtnText: { color: Theme.colors.textOnPrimary, fontSize: 16, fontWeight: '700' },

});
