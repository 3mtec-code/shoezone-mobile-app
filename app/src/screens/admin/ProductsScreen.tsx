import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CompositeScreenProps, useFocusEffect } from '@react-navigation/native';
import { DrawerScreenProps } from '@react-navigation/drawer';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { extractErrorMessage } from '@/api/client';
import { productService } from '@/api/services/productService';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorView } from '@/components/common/ErrorView';
import { LoadingView } from '@/components/common/LoadingView';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/context/ToastContext';
import { useDebounce } from '@/hooks/useDebounce';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow } from '@/theme/spacing';
import { ProductListItem } from '@/types/models';
import { AdminDrawerParamList, AdminProductsStackParamList } from '@/types/navigation';
import { formatPrice } from '@/utils/format';
import { useResponsive } from '@/utils/responsive';

type Props = CompositeScreenProps<
  NativeStackScreenProps<AdminProductsStackParamList, 'AdminProductsList'>,
  DrawerScreenProps<AdminDrawerParamList>
>;

export const ProductsScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { horizontalPadding, contentWidth } = useResponsive();
  const { showToast } = useToast();

  const [query, setQuery] = useState<string>('');
  const debouncedQuery = useDebounce(query, 350);
  const [items, setItems] = useState<ProductListItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProductListItem | null>(null);
  const [deleting, setDeleting] = useState<boolean>(false);

  const loadProducts = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const res = await productService.list({
          q: debouncedQuery.trim() || undefined,
          limit: 50,
        });
        if (res.success && res.data) {
          setItems(res.data.items);
        }
      } catch (err: unknown) {
        setError(extractErrorMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [debouncedQuery]
  );

  useFocusEffect(
    useCallback(() => {
      void loadProducts(false);
    }, [loadProducts])
  );

  useEffect(() => {
    void loadProducts(false);
  }, [loadProducts]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await productService.remove(deleteTarget.id);
      showToast(`${deleteTarget.name} deleted`, 'info');
      setItems((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err: unknown) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={[styles.container, { maxWidth: contentWidth }]}>
          <View style={[styles.header, { paddingHorizontal: horizontalPadding }]}>
            <IconButton icon="menu" onPress={() => navigation.openDrawer()} />
            <Text style={styles.title}>Manage Products</Text>
            <View style={{ width: 44 }} />
          </View>

          <View style={{ paddingHorizontal: horizontalPadding }}>
            <Input
              placeholder="Search products..."
              leftIcon="search-outline"
              value={query}
              onChangeText={setQuery}
            />
          </View>

          {loading ? (
            <LoadingView message="Loading products..." />
          ) : error ? (
            <View style={{ paddingHorizontal: horizontalPadding }}>
              <ErrorView message={error} onRetry={() => void loadProducts(false)} />
            </View>
          ) : (
            <FlatList
              data={items}
              keyExtractor={(item) => String(item.id)}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                paddingHorizontal: horizontalPadding,
                paddingBottom: 96 + insets.bottom,
                flexGrow: 1,
              }}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => void loadProducts(true)}
                  tintColor={colors.primary}
                />
              }
              ListEmptyComponent={
                <EmptyState
                  icon="footsteps-outline"
                  title="No products found"
                  message="Tap the + button below to add your first shoe."
                />
              }
              renderItem={({ item }) => (
                <View style={[styles.card, shadow.card]}>
                  <View style={styles.thumbBox}>
                    {item.image_url ? (
                      <Image
                        source={{ uri: item.image_url }}
                        contentFit="cover"
                        style={styles.thumbImg}
                      />
                    ) : (
                      <Ionicons name="footsteps-outline" size={26} color={colors.textMuted} />
                    )}
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.name} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={styles.meta} numberOfLines={1}>
                      {item.category_name} • {item.colors_count} color(s)
                    </Text>
                    <View style={styles.priceStockRow}>
                      <Text style={styles.price}>{formatPrice(item.price)}</Text>
                      <Text
                        style={[
                          styles.stock,
                          item.stock <= 5 && { color: colors.danger },
                        ]}
                      >
                        Stock: {item.stock}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.actionsCol}>
                    <Pressable
                      onPress={() =>
                        navigation.navigate('ProductForm', { productId: item.id })
                      }
                      style={[styles.iconBtn, { backgroundColor: colors.surfaceMintCard }]}
                      accessibilityLabel="Edit product"
                    >
                      <Ionicons name="create-outline" size={18} color={colors.primary} />
                    </Pressable>
                    <Pressable
                      onPress={() => setDeleteTarget(item)}
                      style={[styles.iconBtn, { backgroundColor: colors.dangerSoft }]}
                      accessibilityLabel="Delete product"
                    >
                      <Ionicons name="trash-outline" size={18} color={colors.danger} />
                    </Pressable>
                  </View>
                </View>
              )}
            />
          )}

          {/* Floating Add Button */}
          <Pressable
            onPress={() => navigation.navigate('ProductForm')}
            style={({ pressed }) => [
              styles.fab,
              shadow.floating,
              { bottom: Math.max(insets.bottom, 16) + 12, right: horizontalPadding },
              pressed && { transform: [{ scale: 0.94 }] },
            ]}
            accessibilityLabel="Add product"
          >
            <Ionicons name="add" size={28} color={colors.white} />
          </Pressable>
        </View>

        <ConfirmDialog
          visible={Boolean(deleteTarget)}
          title="Delete Product"
          message={`Delete "${deleteTarget?.name ?? ''}"? This action cannot be undone.`}
          confirmLabel="Delete"
          destructive
          loading={deleting}
          onConfirm={() => void handleDelete()}
          onCancel={() => setDeleteTarget(null)}
        />
      </SafeAreaView>
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1, width: '100%', alignSelf: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    marginBottom: 4,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: 20,
    color: colors.text,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: 12,
    marginBottom: 12,
    gap: 12,
  },
  thumbBox: {
    width: 66,
    height: 64,
    borderRadius: 14,
    backgroundColor: colors.surfaceMintCard,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImg: { width: '100%', height: '100%' },
  name: {
    fontFamily: fontFamily.semibold,
    fontSize: 15,
    color: colors.text,
  },
  meta: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  priceStockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 6,
  },
  price: {
    fontFamily: fontFamily.bold,
    fontSize: 14.5,
    color: colors.primary,
  },
  stock: {
    fontFamily: fontFamily.medium,
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  actionsCol: {
    gap: 8,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fab: {
    position: 'absolute',
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
