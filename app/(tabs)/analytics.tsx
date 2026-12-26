import { IconSymbol } from '@/components/ui/icon-symbol';
import { Theme } from '@/constants/theme';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { getInventoryItems } from '../../src/services/localStore';
import { generateSustainabilityTips } from '../../src/services/aiService';
import { normalizeCategoryKey } from '../../src/utils/categoryDefaults';

interface CategoryStat {
    name: string;
    icon: string;
    color: string;
    bgColor: string;
    wastedKg: number;
    detail: string;
}

export default function AnalyticsScreen() {
    const { t } = useTranslation();
    const [totalItems, setTotalItems] = useState(0);
    const [activeItems, setActiveItems] = useState(0);
    const [expiredItems, setExpiredItems] = useState(0);
    const [nearExpiryItems, setNearExpiryItems] = useState(0);
    const [categoryStats, setCategoryStats] = useState<CategoryStat[]>([]);
    const [aiTip, setAiTip] = useState<string>('');
    // Menandai bahwa AI tip sudah pernah difetch agar tidak berulang saat snapshot berubah
    const tipFetchedRef = useRef(false);
    const [isLoadingTip, setIsLoadingTip] = useState(false);

    const loadStats = useCallback(async () => {
        try {
            const inventory = await getInventoryItems();

            const today = new Date();
            today.setHours(0, 0, 0, 0);

            let total = 0, active = 0, expired = 0, nearExpiry = 0;
            const catMap: Record<string, { total: number; expired: number; items: string[] }> = {};

            inventory.forEach(item => {
                if (item.status !== 'active') return;

                total++;
                // Kategori tersimpan sebagai key (data lama otomatis dimigrasi oleh localStore)
                const category = normalizeCategoryKey(item.category);

                if (!catMap[category]) catMap[category] = { total: 0, expired: 0, items: [] };
                catMap[category].total++;

                const expDate = new Date(item.expiredDate);
                expDate.setHours(0, 0, 0, 0);
                const diffDays = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

                if (diffDays <= 0) {
                    expired++;
                    catMap[category].expired++;
                    catMap[category].items.push(item.itemName);
                } else if (diffDays <= 3) {
                    nearExpiry++;
                } else {
                    active++;
                }
            });

            setTotalItems(total);
            setActiveItems(active);
            setExpiredItems(expired);
            setNearExpiryItems(nearExpiry);

            // Build category stats (top wasted) — ikon/warna dipetakan per key kategori
            const catColors: Record<string, { icon: any; color: string; bg: string }> = {
                sayur: { icon: 'leaf.fill', color: Theme.colors.success, bg: Theme.colors.successBg },
                buah: { icon: 'applelogo', color: Theme.colors.accent, bg: Theme.colors.accentSoft },
                daging: { icon: 'fork.knife', color: Theme.colors.danger, bg: Theme.colors.dangerBg },
                ikan: { icon: 'fish.fill', color: Theme.colors.teal, bg: Theme.colors.tealBg },
                susu: { icon: 'carton.fill', color: Theme.colors.primary, bg: Theme.colors.primarySoft },
                telur: { icon: 'egg.fill', color: Theme.colors.warning, bg: Theme.colors.warningBg },
                bumbu: { icon: 'flame.fill', color: Theme.colors.accent, bg: Theme.colors.accentSoft },
                minuman: { icon: 'drop.fill', color: Theme.colors.teal, bg: Theme.colors.tealBg },
                lainnya: { icon: 'archivebox.fill', color: Theme.colors.textSecondary, bg: Theme.colors.surfaceMuted },
            };

            const stats: CategoryStat[] = Object.entries(catMap)
                .filter(([_, val]) => val.expired > 0)
                .sort((a, b) => b[1].expired - a[1].expired)
                .slice(0, 3)
                .map(([name, val]) => {
                    const c = catColors[name] || catColors['lainnya'];
                    return {
                        name, // tetap key — dirender via t('category.' + name)
                        icon: c.icon,
                        color: c.color,
                        bgColor: c.bg,
                        wastedKg: Number((val.expired * 0.35).toFixed(1)),
                        detail: val.items.slice(0, 2).join(' & ') || t('analytics.expiredDetail'),
                    };
                });
            setCategoryStats(stats);

            // Fetch AI Tip if we have data and haven't fetched yet
            if (!tipFetchedRef.current) {
                tipFetchedRef.current = true;
                setIsLoadingTip(true);
                const wastedList = Object.entries(catMap).filter(([_, v]) => v.expired > 0).flatMap(([_, v]) => v.items);
                // Kirim nama kategori yang sudah diterjemahkan agar prompt AI terbaca jelas
                const consumedList = Object.entries(catMap).filter(([_, v]) => v.total > v.expired).map(([k]) => t('category.' + k));

                generateSustainabilityTips(wastedList.slice(0, 5), consumedList.slice(0, 5))
                    .then(tip => setAiTip(tip))
                    .catch(() => setAiTip(t('analytics.tipError')))
                    .finally(() => setIsLoadingTip(false));
            }

        } catch (error) {
            console.error('Gagal memuat statistik:', error);
        }
    }, [t]);

    useFocusEffect(
        useCallback(() => {
            loadStats();
        }, [loadStats])
    );

    // Calculations
    const consumed = activeItems + nearExpiryItems;
    const wasted = expiredItems;
    const totalKg = Number(((consumed + wasted) * 0.35).toFixed(1));
    const consumedKg = Number((consumed * 0.35).toFixed(1));
    const wastedKg = Number((wasted * 0.35).toFixed(1));
    const consumedPct = totalItems > 0 ? Math.round((consumed / totalItems) * 100) : 100;
    const wastedPct = totalItems > 0 ? Math.round((wasted / totalItems) * 100) : 0;
    const savingsRp = Math.round(consumed * 15000); // ~Rp15k per item saved
    const co2Reduced = Number((consumed * 2.5).toFixed(1)); // ~2.5 kg CO2 per item

    // Donut chart values
    const circumference = 2 * Math.PI * 45;
    const consumedDash = (consumedPct / 100) * circumference;
    const wastedDash = (wastedPct / 100) * circumference;

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>{t('analytics.title')}</Text>
                <Text style={styles.headerSubtitle}>{t('analytics.subtitle')}</Text>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent}>

                {/* Donut Chart Card */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>{t('analytics.consumedVsWasted')}</Text>
                    <View style={styles.chartRow}>
                        <View style={styles.chartContainer}>
                            <Svg width={130} height={130} viewBox="0 0 120 120">
                                {/* Background circle */}
                                <Circle cx={60} cy={60} r={45} stroke={Theme.colors.border} strokeWidth={11} fill="none" />
                                {/* Consumed arc */}
                                <Circle
                                    cx={60} cy={60} r={45} stroke={Theme.colors.success} strokeWidth={11} fill="none"
                                    strokeDasharray={`${consumedDash} ${circumference}`}
                                    strokeDashoffset={0} strokeLinecap="round"
                                    rotation={-90} origin="60, 60"
                                />
                                {/* Wasted arc */}
                                {wastedPct > 0 && (
                                    <Circle
                                        cx={60} cy={60} r={45} stroke={Theme.colors.danger} strokeWidth={11} fill="none"
                                        strokeDasharray={`${wastedDash} ${circumference}`}
                                        strokeDashoffset={-consumedDash} strokeLinecap="round"
                                        rotation={-90} origin="60, 60"
                                    />
                                )}
                            </Svg>
                            <View style={styles.chartCenter}>
                                <Text style={styles.chartBig}>{totalKg}</Text>
                                <Text style={styles.chartLabel}>{t('analytics.totalKg')}</Text>
                            </View>
                        </View>

                        <View style={styles.legendColumn}>
                            <View style={styles.legendItem}>
                                <View style={[styles.legendDot, { backgroundColor: Theme.colors.success }]} />
                                <View>
                                    <Text style={styles.legendLabel}>{t('analytics.consumed')}</Text>
                                    <Text style={styles.legendValue}>{consumedKg} kg ({consumedPct}%)</Text>
                                </View>
                            </View>
                            <View style={styles.legendItem}>
                                <View style={[styles.legendDot, { backgroundColor: Theme.colors.danger }]} />
                                <View>
                                    <Text style={styles.legendLabel}>{t('analytics.wasted')}</Text>
                                    <Text style={styles.legendValue}>{wastedKg} kg ({wastedPct}%)</Text>
                                </View>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Stats Grid */}
                <View style={styles.statsGrid}>
                    <View style={styles.statCard}>
                        <View style={styles.statIconRow}>
                            <Text style={{ fontSize: 17 }}>💰</Text>
                            <Text style={styles.statLabel}>{t('analytics.savings')}</Text>
                        </View>
                        <Text style={styles.statValue}>Rp {savingsRp.toLocaleString('id-ID')}</Text>
                        <Text style={styles.statHint}>{t('analytics.savingsHint')}</Text>
                    </View>
                    <View style={[styles.statCard, styles.statCardPrimary]}>
                        <View style={styles.statIconRow}>
                            <Text style={{ fontSize: 17 }}>🌍</Text>
                            <Text style={[styles.statLabel, { color: Theme.colors.textOnPrimary }]}>{t('analytics.ecoImpact')}</Text>
                        </View>
                        <Text style={[styles.statValue, { color: Theme.colors.textOnPrimary }]}>-{co2Reduced} kg</Text>
                        <Text style={[styles.statHint, { color: Theme.colors.textOnPrimary, opacity: 0.85 }]}>{t('analytics.co2Hint')}</Text>
                    </View>
                </View>

                {/* Top Wasted Categories */}
                {categoryStats.length > 0 && (
                    <View style={styles.sectionBlock}>
                        <Text style={styles.sectionTitle}>{t('analytics.topWasted')}</Text>
                        {categoryStats.map((cat, idx) => {
                            const maxWaste = categoryStats[0]?.wastedKg || 1;
                            const barWidth = Math.max((cat.wastedKg / maxWaste) * 100, 10);
                            return (
                                <View key={idx} style={styles.catCard}>
                                    <View style={[styles.catIcon, { backgroundColor: cat.bgColor }]}>
                                        <IconSymbol name={cat.icon as any} size={20} color={cat.color} />
                                    </View>
                                    <View style={styles.catContent}>
                                        <Text style={styles.catName}>{t('category.' + cat.name)}</Text>
                                        <Text style={styles.catDetail}>{cat.detail}</Text>
                                    </View>
                                    <View style={styles.catRight}>
                                        <Text style={styles.catWaste}>{cat.wastedKg} kg</Text>
                                        <View style={styles.catBar}>
                                            <View style={[styles.catBarFill, { width: `${barWidth}%` }]} />
                                        </View>
                                    </View>
                                </View>
                            );
                        })}
                    </View>
                )}

                {categoryStats.length === 0 && (
                    <View style={styles.sectionBlock}>
                        <Text style={styles.sectionTitle}>{t('analytics.topWasted')}</Text>
                        <View style={styles.emptyCard}>
                            <View style={styles.emptyIconCircle}>
                                <IconSymbol name="checkmark.seal.fill" size={28} color={Theme.colors.primary} />
                            </View>
                            <Text style={styles.emptyText}>{t('analytics.noWaste')}</Text>
                        </View>
                    </View>
                )}

                {/* Tip Card */}
                <View style={styles.tipCard}>
                    <View style={{ marginTop: 2 }}>
                        <IconSymbol name="sparkles" size={22} color={Theme.colors.accent} />
                    </View>
                    <View style={styles.tipContent}>
                        <Text style={styles.tipTitle}>{t('analytics.aiInsights')}</Text>
                        {isLoadingTip ? (
                            <ActivityIndicator size="small" color={Theme.colors.accent} style={{ alignSelf: 'flex-start', marginTop: 4 }} />
                        ) : (
                            <Text style={styles.tipText}>{aiTip || t('analytics.tipFallback')}</Text>
                        )}
                    </View>
                </View>

                <View style={{ height: 40 }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Theme.colors.bg },
    header: { paddingTop: 56, paddingHorizontal: Theme.spacing.xl, paddingBottom: Theme.spacing.lg, backgroundColor: Theme.colors.surface, borderBottomWidth: 1, borderColor: Theme.colors.border },
    headerTitle: { ...Theme.typography.title, color: Theme.colors.textPrimary },
    headerSubtitle: { ...Theme.typography.bodySmall, color: Theme.colors.textSecondary, marginTop: 4 },
    scrollContent: { padding: Theme.spacing.xl, paddingBottom: 110 },

    // Donut Card
    card: { backgroundColor: Theme.colors.surface, borderRadius: Theme.radius.lg, padding: Theme.spacing.xl, marginBottom: Theme.spacing.lg, borderWidth: 1, borderColor: Theme.colors.border, ...Theme.shadows.card },
    cardTitle: { ...Theme.typography.cardTitle, color: Theme.colors.textPrimary, marginBottom: Theme.spacing.lg },
    chartRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    chartContainer: { position: 'relative', width: 130, height: 130, justifyContent: 'center', alignItems: 'center' },
    chartCenter: { position: 'absolute', alignItems: 'center' },
    chartBig: { fontSize: 24, fontWeight: '800', color: Theme.colors.textPrimary },
    chartLabel: { fontSize: 10, fontWeight: '700', color: Theme.colors.textMuted, marginTop: 2 },
    legendColumn: { flex: 1, paddingLeft: Theme.spacing.xl, gap: 14 },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    legendDot: { width: 11, height: 11, borderRadius: 6 },
    legendLabel: { ...Theme.typography.caption, color: Theme.colors.textSecondary },
    legendValue: { fontSize: 14, fontWeight: '700', color: Theme.colors.textPrimary },

    // Stats Grid
    statsGrid: { flexDirection: 'row', gap: Theme.spacing.md, marginBottom: Theme.spacing.xl },
    statCard: { flex: 1, backgroundColor: Theme.colors.surface, borderRadius: Theme.radius.lg, padding: 18, borderWidth: 1, borderColor: Theme.colors.border, ...Theme.shadows.card },
    statCardPrimary: { backgroundColor: Theme.colors.primaryDark, borderColor: Theme.colors.primaryDark },
    statIconRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
    statLabel: { fontSize: 12, fontWeight: '700', color: Theme.colors.primaryDark },
    statValue: { fontSize: 20, fontWeight: '800', color: Theme.colors.textPrimary, marginBottom: 4 },
    statHint: { fontSize: 11, color: Theme.colors.textMuted, fontWeight: '600' },

    // Section
    sectionBlock: { marginBottom: Theme.spacing.xl },
    sectionTitle: { ...Theme.typography.sectionTitle, color: Theme.colors.textPrimary, marginBottom: Theme.spacing.md },

    // Category Cards
    catCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: Theme.colors.surface, borderRadius: Theme.radius.md, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: Theme.colors.border, ...Theme.shadows.card },
    catIcon: { width: 40, height: 40, borderRadius: Theme.radius.sm, justifyContent: 'center', alignItems: 'center', marginRight: Theme.spacing.md },
    catContent: { flex: 1 },
    catName: { fontSize: 14, fontWeight: '700', color: Theme.colors.textPrimary },
    catDetail: { ...Theme.typography.caption, color: Theme.colors.textMuted, marginTop: 2 },
    catRight: { alignItems: 'flex-end' },
    catWaste: { fontSize: 14, fontWeight: '700', color: Theme.colors.danger, marginBottom: 4 },
    catBar: { width: 64, height: 5, backgroundColor: Theme.colors.surfaceMuted, borderRadius: 3, overflow: 'hidden' },
    catBarFill: { height: 5, backgroundColor: Theme.colors.danger, borderRadius: 3 },

    // Empty
    emptyCard: { backgroundColor: Theme.colors.surface, borderRadius: Theme.radius.md, padding: Theme.spacing.xxl, alignItems: 'center', borderWidth: 1, borderColor: Theme.colors.border },
    emptyIconCircle: { width: 54, height: 54, borderRadius: 27, backgroundColor: Theme.colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: Theme.spacing.md },
    emptyText: { ...Theme.typography.bodySmall, color: Theme.colors.textSecondary, textAlign: 'center' },

    // Tip
    tipCard: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: Theme.colors.accentSoft, borderWidth: 1, borderColor: Theme.colors.accentBorder, borderRadius: Theme.radius.md, padding: Theme.spacing.lg, gap: 12 },
    tipContent: { flex: 1 },
    tipTitle: { fontSize: 14, fontWeight: '700', color: Theme.colors.accent, marginBottom: 4 },
    tipText: { ...Theme.typography.bodySmall, color: Theme.colors.textSecondary, lineHeight: 20 },
});
