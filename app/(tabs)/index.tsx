import { ConfirmModal } from '@/components/ui/confirm-modal';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { showToast } from '@/components/ui/toast';
import { Theme } from '@/constants/theme';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { InventoryItem, deleteInventoryItem, getInventoryItems, getProfile, setProfileName } from '../../src/services/localStore';

const calculateDaysRemaining = (expiredDate: Date) => {
  if (!expiredDate) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expDate = new Date(expiredDate);
  expDate.setHours(0, 0, 0, 0);

  const diffTime = expDate.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

export default function InventoryDashboard() {
  const router = useRouter();
  const { t } = useTranslation();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState('');
  const [firstName, setFirstName] = useState('User');
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<{ id: string, name: string } | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);

  const didInitialLoad = useRef(false);

  const loadData = useCallback(async () => {
    if (!didInitialLoad.current) setLoading(true);
    try {
      const [inventory, profile] = await Promise.all([getInventoryItems(), getProfile()]);
      setItems(inventory);
      setFirstName(profile.name || 'User');
    } catch (error) {
      console.error('Gagal memuat inventory:', error);
    } finally {
      didInitialLoad.current = true;
      setLoading(false);
    }
  }, []);

  // Muat ulang setiap kali tab mendapat fokus, agar data dari layar lain ikut ter-refresh
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleMarkAsDeleted = (id: string, itemName: string) => {
    setItemToDelete({ id, name: itemName });
    setDeleteModalVisible(true);
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;

    const { id } = itemToDelete;
    setDeleteModalVisible(false);

    try {
      await deleteInventoryItem(id);
      setItems(prevItems => prevItems.filter(item => item.id !== id));
    } catch (error) {
      console.error("Error deleting item: ", error);
      showToast('error', t('fridge.deleteFailed'));
    } finally {
      setItemToDelete(null);
    }
  };

  const handleSaveName = async () => {
    if (!editedName.trim()) {
      setIsEditingName(false);
      return;
    }
    const newName = editedName.trim();
    setFirstName(newName);
    setIsEditingName(false);

    try {
      await setProfileName(newName);
    } catch (error) {
      console.error('Failed to update name', error);
    }
  };

  // Group items
  const filteredItems = items.filter(item => item.itemName.toLowerCase().includes(searchQuery.toLowerCase()));

  const stats = { fresh: 0, soon: 0, expired: 0 };
  const soonItems: any[] = [];
  const weekItems: any[] = [];
  const freshItems: any[] = [];

  filteredItems.forEach(item => {
    const days = calculateDaysRemaining(item.expiredDate);
    if (days < 0) {
      stats.expired++;
      soonItems.push({ ...item, days }); // Treat expired as soon/critical too
    } else if (days <= 2) {
      stats.soon++;
      soonItems.push({ ...item, days });
    } else if (days <= 7) {
      stats.soon++; // Counted as 'use soon' in overview? The design says 4 "Use soon"
      weekItems.push({ ...item, days });
    } else {
      stats.fresh++;
      freshItems.push({ ...item, days });
    }
  });

  const ProgressBar = ({ days }: { days: number }) => {
    let color: string = Theme.colors.success;
    let width = '100%';
    if (days <= 2) { color = Theme.colors.danger; width = '18%'; }
    else if (days <= 7) { color = Theme.colors.warningBase; width = '48%'; }

    return (
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { backgroundColor: color, width: width as any }]} />
      </View>
    );
  };

  const ItemCard = ({ item, color, badgeBg }: { item: any, color: string, badgeBg: string }) => {
    // Ikon per key kategori (kategori tersimpan sebagai key, lihat normalizeCategoryKey)
    const CATEGORY_EMOJI: Record<string, string> = {
        sayur: '🥬',
        buah: '🍎',
        daging: '🥩',
        ikan: '🐟',
        susu: '🥛',
        telur: '🥚',
        bumbu: '🧂',
        minuman: '🧃',
        lainnya: '🛒',
    };
    let emoji = '🛒'; // Default ikon keranjang
    if (CATEGORY_EMOJI[item.category]) emoji = CATEGORY_EMOJI[item.category];

    // Fallback based on item string parsing untuk deteksi kata populer —
    // hanya dipakai jika kategori belum memberi emoji spesifik (mis. 'lainnya'),
    // agar emoji kategori (mis. bayam → 🥬) tidak tertimpa oleh kata yang mirip.
    if (emoji === '🛒') {
        if (item.itemName.toLowerCase().includes('susu') || item.itemName.toLowerCase().includes('milk')) emoji = '🥛';
        if (item.itemName.toLowerCase().includes('alpukat') || item.itemName.toLowerCase().includes('avocado')) emoji = '🥑';
        if (item.itemName.toLowerCase().includes('ayam') || item.itemName.toLowerCase().includes('chicken')) emoji = '🍗';
        if (item.itemName.toLowerCase().includes('telur') || item.itemName.toLowerCase().includes('egg')) emoji = '🥚';
    }

    return (
      <View style={styles.itemCard}>
        <View style={styles.itemIconBox}>
          <Text style={{ fontSize: 22 }}>{emoji}</Text>
        </View>
        <View style={styles.itemDetails}>
          <View style={styles.itemTopRow}>
            <Text style={styles.itemName} numberOfLines={1}>{item.itemName}</Text>
            <View style={[styles.statusBadge, { backgroundColor: badgeBg }]}>
              <Text style={[styles.statusBadgeText, { color }]}>
                {item.days < 0 ? t('fridge.expired') : t('fridge.daysLeft', { count: item.days })}
              </Text>
            </View>
          </View>
          <ProgressBar days={item.days} />
        </View>

        <TouchableOpacity
          onPress={() => handleMarkAsDeleted(item.id, item.itemName)}
          style={styles.deleteBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <IconSymbol name="trash.fill" size={18} color={Theme.colors.danger} />
        </TouchableOpacity>
      </View>
    );
  };

  if (loading) {
    return <View style={styles.centered}><ActivityIndicator size="large" color={Theme.colors.primary} /></View>;
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>{t('fridge.greeting')}</Text>
            {isEditingName ? (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <TextInput
                  style={[styles.title, { borderBottomWidth: 1.5, borderColor: Theme.colors.primary, padding: 0, minWidth: 150 }]}
                  value={editedName}
                  onChangeText={setEditedName}
                  onSubmitEditing={handleSaveName}
                  autoFocus
                  returnKeyType="done"
                />
                <TouchableOpacity onPress={handleSaveName} style={{ marginLeft: 8, padding: 4 }}>
                  <IconSymbol name="checkmark.seal.fill" size={24} color={Theme.colors.primary} />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity onPress={() => { setEditedName(firstName); setIsEditingName(true); }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={styles.title}>{t('fridge.title', { name: firstName })}</Text>
                  <IconSymbol name="pencil" size={18} color={Theme.colors.textMuted} style={{ marginLeft: 8 }} />
                </View>
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity style={styles.bellIcon} onPress={() => setShowNotifications(true)}>
            <IconSymbol name="bell.fill" size={22} color={Theme.colors.textPrimary} />
            {soonItems.length > 0 && <View style={styles.notificationDot} />}
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View style={styles.searchBar}>
          <IconSymbol name="magnifyingglass" size={19} color={Theme.colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder={t('fridge.searchPlaceholder')}
            placeholderTextColor={Theme.colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* Overview Row (equal-width 3-column grid so nothing clips) */}
        <Text style={[styles.sectionTitle, { marginBottom: Theme.spacing.md }]}>{t('fridge.overview')}</Text>
        <View style={styles.overviewRow}>
          <View style={styles.overviewCard}>
            <View style={[styles.overviewIconBg, { backgroundColor: Theme.colors.successBg }]}>
              <IconSymbol name="leaf.fill" size={18} color={Theme.colors.success} />
            </View>
            <Text style={styles.overviewValue}>{stats.fresh}</Text>
            <Text style={styles.overviewLabel} numberOfLines={1}>{t('fridge.freshItems')}</Text>
          </View>
          <View style={styles.overviewCard}>
            <View style={[styles.overviewIconBg, { backgroundColor: Theme.colors.warningBg }]}>
              <IconSymbol name="clock.fill" size={18} color={Theme.colors.warningBase} />
            </View>
            <Text style={styles.overviewValue}>{stats.soon}</Text>
            <Text style={styles.overviewLabel} numberOfLines={1}>{t('fridge.useSoon')}</Text>
          </View>
          <View style={[styles.overviewCard, { borderColor: Theme.colors.dangerBorder }]}>
            <View style={[styles.overviewIconBg, { backgroundColor: Theme.colors.dangerBg }]}>
              <IconSymbol name="exclamationmark.triangle.fill" size={18} color={Theme.colors.danger} />
            </View>
            <Text style={[styles.overviewValue, { color: Theme.colors.danger }]}>{stats.expired}</Text>
            <Text style={[styles.overviewLabel, { color: Theme.colors.danger }]} numberOfLines={1}>{t('fridge.expiring')}</Text>
          </View>
        </View>

        {/* Lists */}
        {soonItems.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <IconSymbol name="exclamationmark.circle.fill" size={18} color={Theme.colors.danger} />
              <Text style={[styles.sectionTitle, { color: Theme.colors.danger, flex: 1, marginLeft: 6 }]}>{t('fridge.expiringSoon')}</Text>
              <View style={[styles.badgeCritical, { backgroundColor: Theme.colors.dangerBg }]}>
                <Text style={[styles.badgeCriticalText, { color: Theme.colors.danger }]}>{t('fridge.critical')}</Text>
              </View>
            </View>
            {soonItems.map(item => (
              <ItemCard key={item.id} item={item} color={Theme.colors.danger} badgeBg={Theme.colors.dangerBg} />
            ))}
          </View>
        )}

        {weekItems.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <IconSymbol name="clock.fill" size={18} color={Theme.colors.warning} />
              <Text style={[styles.sectionTitle, { color: Theme.colors.warning, marginLeft: 6 }]}>{t('fridge.useWithinWeek')}</Text>
            </View>
            {weekItems.map(item => (
              <ItemCard key={item.id} item={item} color={Theme.colors.warning} badgeBg={Theme.colors.warningBg} />
            ))}
          </View>
        )}

        {freshItems.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <IconSymbol name="checkmark.seal.fill" size={18} color={Theme.colors.success} />
              <Text style={[styles.sectionTitle, { color: Theme.colors.textPrimary, marginLeft: 6 }]}>{t('fridge.freshGood')}</Text>
            </View>
            {freshItems.map(item => (
              <ItemCard key={item.id} item={item} color={Theme.colors.success} badgeBg={Theme.colors.successBg} />
            ))}
          </View>
        )}

        {items.length === 0 && (
          <View style={styles.emptyContainer}>
            <IconSymbol name="archivebox" size={48} color={Theme.colors.border} />
            <Text style={styles.emptyText}>{t('fridge.emptyTitle')}</Text>
            <Text style={styles.emptySub}>{t('fridge.emptySub')}</Text>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => router.push('/add')} activeOpacity={0.85}>
        <IconSymbol name="plus" size={28} color={Theme.colors.textOnPrimary} />
      </TouchableOpacity>

      <ConfirmModal
        visible={deleteModalVisible}
        title={t('fridge.deleteItemTitle')}
        message={t('fridge.deleteItemMessage', { name: itemToDelete?.name })}
        onConfirm={confirmDelete}
        onCancel={() => {
          setDeleteModalVisible(false);
          setItemToDelete(null);
        }}
      />

      {/* Notifications Popover */}
      <Modal
        transparent
        visible={showNotifications}
        animationType="fade"
        onRequestClose={() => setShowNotifications(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowNotifications(false)}>
          <Pressable style={styles.notifModalContent}>
            <View style={styles.notifModalHeader}>
              <Text style={styles.notifModalTitle}>{t('fridge.notificationsTitle')}</Text>
              <TouchableOpacity onPress={() => setShowNotifications(false)} style={{ padding: 4 }}>
                <IconSymbol name="xmark" size={20} color={Theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 350 }} showsVerticalScrollIndicator={false}>
              {soonItems.length === 0 ? (
                <View style={{ padding: 32, alignItems: 'center' }}>
                  <IconSymbol name="bell.slash" size={32} color={Theme.colors.border} />
                  <Text style={{ color: Theme.colors.textSecondary, marginTop: 12 }}>{t('fridge.noAlerts')}</Text>
                </View>
              ) : (
                soonItems.map((item, index) => (
                  <View key={item.id + index} style={styles.notifCard}>
                     <View style={[styles.notifIconBox, { backgroundColor: item.days <= 0 ? Theme.colors.dangerBg : Theme.colors.warningBg }]}>
                        <IconSymbol
                          name={item.days <= 0 ? 'exclamationmark.triangle.fill' : 'clock.fill'}
                          size={18}
                          color={item.days <= 0 ? Theme.colors.danger : Theme.colors.warning}
                        />
                     </View>
                     <View style={{ flex: 1 }}>
                        <Text style={styles.notifTitle}>{item.days <= 0 ? t('fridge.expired') : t('fridge.expiringSoon')}</Text>
                        <Text style={styles.notifMessage}>{item.days <= 0 ? t('fridge.expiredMessage', { name: item.itemName }) : t('fridge.expiringMessage', { name: item.itemName, count: item.days })}</Text>
                     </View>
                  </View>
                ))
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.bg },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Theme.colors.bg },
  scrollContent: { padding: Theme.spacing.xl, paddingTop: 56, paddingBottom: 140 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Theme.spacing.xl },
  greeting: { ...Theme.typography.bodySmall, color: Theme.colors.textSecondary, marginBottom: 2, fontWeight: '500' },
  title: { ...Theme.typography.title, color: Theme.colors.textPrimary },
  bellIcon: { position: 'relative', width: 42, height: 42, justifyContent: 'center', alignItems: 'center', backgroundColor: Theme.colors.surface, borderRadius: 21, borderWidth: 1, borderColor: Theme.colors.border, ...Theme.shadows.card },
  notificationDot: { position: 'absolute', top: 8, right: 9, width: 9, height: 9, borderRadius: 5, backgroundColor: Theme.colors.danger, borderWidth: 1.5, borderColor: Theme.colors.surface },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: Theme.colors.surface, borderRadius: Theme.radius.md, paddingHorizontal: 14, paddingVertical: 12, marginBottom: Theme.spacing.xxl, borderWidth: 1, borderColor: Theme.colors.border, ...Theme.shadows.card },
  searchInput: { marginLeft: 10, fontSize: 15, color: Theme.colors.textPrimary, flex: 1 },
  sectionTitle: { ...Theme.typography.sectionTitle, color: Theme.colors.textPrimary },
  overviewRow: { flexDirection: 'row', gap: Theme.spacing.sm, marginBottom: Theme.spacing.xxl },
  overviewCard: { flex: 1, backgroundColor: Theme.colors.surface, borderRadius: Theme.radius.lg, padding: 14, borderWidth: 1, borderColor: Theme.colors.border, ...Theme.shadows.card },
  overviewIconBg: { alignSelf: 'flex-start', padding: 8, borderRadius: Theme.radius.sm, marginBottom: Theme.spacing.md },
  overviewValue: { ...Theme.typography.statNumber, color: Theme.colors.textPrimary, marginBottom: 2 },
  overviewLabel: { ...Theme.typography.caption, color: Theme.colors.textSecondary, fontWeight: '600' },
  section: { marginBottom: Theme.spacing.xxl },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', marginBottom: Theme.spacing.md },
  badgeCritical: { borderRadius: Theme.radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  badgeCriticalText: { fontSize: 11, fontWeight: '700' },
  itemCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: Theme.colors.surface, borderRadius: Theme.radius.lg, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: Theme.colors.border, ...Theme.shadows.card },
  itemIconBox: { width: 46, height: 46, borderRadius: Theme.radius.md, backgroundColor: Theme.colors.surfaceMuted, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  itemDetails: { flex: 1, marginRight: 10 },
  itemTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 8 },
  itemName: { ...Theme.typography.cardTitle, color: Theme.colors.textPrimary, flexShrink: 1 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: Theme.radius.sm },
  statusBadgeText: { fontSize: 11, fontWeight: '700' },
  progressTrack: { height: 6, backgroundColor: Theme.colors.surfaceMuted, borderRadius: 3, width: '100%', overflow: 'hidden' },
  progressFill: { height: 6, borderRadius: 3 },
  deleteBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: Theme.colors.dangerBg, justifyContent: 'center', alignItems: 'center' },
  emptyContainer: { alignItems: 'center', marginTop: 48, paddingHorizontal: Theme.spacing.xl },
  emptyText: { ...Theme.typography.sectionTitle, color: Theme.colors.textPrimary, marginTop: Theme.spacing.md },
  emptySub: { ...Theme.typography.bodySmall, color: Theme.colors.textSecondary, marginTop: Theme.spacing.xs, textAlign: 'center' },
  fab: { position: 'absolute', right: Theme.spacing.xl, bottom: 96, width: 56, height: 56, borderRadius: 28, backgroundColor: Theme.colors.primary, justifyContent: 'center', alignItems: 'center', ...Theme.shadows.fab },
  modalOverlay: { flex: 1, backgroundColor: Theme.colors.overlay, justifyContent: 'flex-start', alignItems: 'flex-end', padding: Theme.spacing.xl, paddingTop: 96 },
  notifModalContent: { backgroundColor: Theme.colors.surface, borderRadius: Theme.radius.xl, width: 320, borderWidth: 1, borderColor: Theme.colors.border, ...Theme.shadows.elevated, overflow: 'hidden' },
  notifModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Theme.spacing.lg, borderBottomWidth: 1, borderBottomColor: Theme.colors.borderSubtle },
  notifModalTitle: { ...Theme.typography.cardTitle, color: Theme.colors.textPrimary },
  notifCard: { flexDirection: 'row', padding: Theme.spacing.lg, borderBottomWidth: 1, borderBottomColor: Theme.colors.borderSubtle },
  notifIconBox: { width: 38, height: 38, borderRadius: 19, justifyContent: 'center', alignItems: 'center', marginRight: Theme.spacing.md },
  notifTitle: { fontSize: 14, fontWeight: '700', color: Theme.colors.textPrimary, marginBottom: 2 },
  notifMessage: { ...Theme.typography.bodySmall, color: Theme.colors.textSecondary },
});
