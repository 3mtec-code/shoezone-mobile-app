import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DrawerScreenProps } from '@react-navigation/drawer';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Ionicons } from '@expo/vector-icons';
import { extractErrorMessage } from '@/api/client';
import { categoryService } from '@/api/services/categoryService';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorView } from '@/components/common/ErrorView';
import { LoadingView } from '@/components/common/LoadingView';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { IconButton } from '@/components/ui/IconButton';
import { FormInput } from '@/components/ui/Input';
import { useToast } from '@/context/ToastContext';
import { useFetch } from '@/hooks/useFetch';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow } from '@/theme/spacing';
import { Category } from '@/types/models';
import { AdminDrawerParamList } from '@/types/navigation';
import { useResponsive } from '@/utils/responsive';
import { CategoryFormValues, categorySchema } from '@/utils/validation';

type Props = DrawerScreenProps<AdminDrawerParamList, 'Categories'>;

export const CategoriesScreen: React.FC<Props> = ({ navigation }) => {
  const { horizontalPadding, contentWidth } = useResponsive();
  const { showToast } = useToast();

  const fetchCategories = useCallback(async (): Promise<Category[]> => {
    const res = await categoryService.list();
    return res.data ?? [];
  }, []);

  const { data, loading, refreshing, error, refetch } = useFetch<Category[]>(fetchCategories);

  const [adding, setAdding] = useState<boolean>(false);
  const [editTarget, setEditTarget] = useState<Category | null>(null);
  const [savingEdit, setSavingEdit] = useState<boolean>(false);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState<boolean>(false);

  const addForm = useForm<CategoryFormValues>({
    resolver: yupResolver(categorySchema),
    defaultValues: { name: '' },
  });

  const editForm = useForm<CategoryFormValues>({
    resolver: yupResolver(categorySchema),
    defaultValues: { name: '' },
  });

  const handleCreate = async (values: CategoryFormValues) => {
    setAdding(true);
    try {
      await categoryService.create(values.name.trim());
      showToast('Category added!', 'success');
      addForm.reset({ name: '' });
      await refetch(true);
    } catch (err: unknown) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setAdding(false);
    }
  };

  const openEdit = (cat: Category) => {
    setEditTarget(cat);
    editForm.reset({ name: cat.name });
  };

  const handleUpdate = async (values: CategoryFormValues) => {
    if (!editTarget) return;
    setSavingEdit(true);
    try {
      await categoryService.update(editTarget.id, values.name.trim());
      showToast('Category renamed!', 'success');
      setEditTarget(null);
      await refetch(true);
    } catch (err: unknown) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await categoryService.remove(deleteTarget.id);
      showToast('Category deleted.', 'info');
      setDeleteTarget(null);
      await refetch(true);
    } catch (err: unknown) {
      // Shows clear server error if category has assigned products
      showToast(extractErrorMessage(err), 'error');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={[styles.container, { maxWidth: Math.min(contentWidth, 620) }]}>
          <View style={[styles.header, { paddingHorizontal: horizontalPadding }]}>
            <IconButton icon="menu" onPress={() => navigation.openDrawer()} />
            <Text style={styles.title}>Categories</Text>
            <View style={{ width: 44 }} />
          </View>

          <View style={[styles.addCard, shadow.card, { marginHorizontal: horizontalPadding }]}>
            <FormInput
              control={addForm.control}
              name="name"
              label="New Category"
              placeholder="e.g. Basketball"
              leftIcon="pricetag-outline"
            />
            <Button
              title="Add Category"
              icon="add-circle-outline"
              loading={adding}
              onPress={addForm.handleSubmit(handleCreate)}
              fullWidth
            />
          </View>

          {loading ? (
            <LoadingView message="Loading categories..." />
          ) : error ? (
            <View style={{ paddingHorizontal: horizontalPadding }}>
              <ErrorView message={error} onRetry={() => void refetch(false)} />
            </View>
          ) : (
            <FlatList
              data={data ?? []}
              keyExtractor={(item) => String(item.id)}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                paddingHorizontal: horizontalPadding,
                paddingBottom: 28,
                flexGrow: 1,
              }}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => void refetch(true)}
                  tintColor={colors.primary}
                />
              }
              ListEmptyComponent={
                <EmptyState icon="pricetags-outline" title="No categories yet" />
              }
              renderItem={({ item }) => (
                <View style={[styles.rowCard, shadow.card]}>
                  <View style={styles.iconCircle}>
                    <Ionicons name="pricetag" size={18} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.catName}>{item.name}</Text>
                    <Text style={styles.catCount}>
                      {item.product_count ?? 0} product(s)
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => openEdit(item)}
                    style={[styles.actionBtn, { backgroundColor: colors.surfaceMintCard }]}
                  >
                    <Ionicons name="create-outline" size={18} color={colors.primary} />
                  </Pressable>
                  <Pressable
                    onPress={() => setDeleteTarget(item)}
                    style={[styles.actionBtn, { backgroundColor: colors.dangerSoft }]}
                  >
                    <Ionicons name="trash-outline" size={18} color={colors.danger} />
                  </Pressable>
                </View>
              )}
            />
          )}
        </View>

        {/* Rename Modal */}
        <Modal
          visible={Boolean(editTarget)}
          transparent
          animationType="fade"
          onRequestClose={() => setEditTarget(null)}
          statusBarTranslucent
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setEditTarget(null)}>
            <Pressable style={[styles.modalCard, shadow.floating]} onPress={() => {}}>
              <Text style={styles.modalTitle}>Rename Category</Text>
              <FormInput
                control={editForm.control}
                name="name"
                label="Category Name"
                leftIcon="pricetag-outline"
              />
              <View style={styles.modalActions}>
                <Button
                  title="Cancel"
                  variant="secondary"
                  onPress={() => setEditTarget(null)}
                  style={{ flex: 1 }}
                />
                <Button
                  title="Save"
                  loading={savingEdit}
                  onPress={editForm.handleSubmit(handleUpdate)}
                  style={{ flex: 1 }}
                />
              </View>
            </Pressable>
          </Pressable>
        </Modal>

        <ConfirmDialog
          visible={Boolean(deleteTarget)}
          title="Delete Category"
          message={`Delete "${deleteTarget?.name ?? ''}"?`}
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
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: 20,
    color: colors.text,
  },
  addCard: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: 16,
    marginBottom: 14,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 14,
    marginBottom: 10,
    gap: 10,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.surfaceMintCard,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catName: {
    fontFamily: fontFamily.semibold,
    fontSize: 15,
    color: colors.text,
  },
  catCount: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  actionBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: 20,
    maxWidth: 400,
    width: '100%',
    alignSelf: 'center',
  },
  modalTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 18,
    color: colors.text,
    marginBottom: 14,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
});
