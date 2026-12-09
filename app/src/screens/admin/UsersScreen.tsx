import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DrawerScreenProps } from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import { extractErrorMessage } from '@/api/client';
import { adminService } from '@/api/services/adminService';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorView } from '@/components/common/ErrorView';
import { LoadingView } from '@/components/common/LoadingView';
import { Chip } from '@/components/ui/Chip';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useDebounce } from '@/hooks/useDebounce';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow } from '@/theme/spacing';
import { User, UserRole } from '@/types/models';
import { AdminDrawerParamList } from '@/types/navigation';
import { getInitials } from '@/utils/format';
import { useResponsive } from '@/utils/responsive';

type Props = DrawerScreenProps<AdminDrawerParamList, 'Users'>;

export const UsersScreen: React.FC<Props> = ({ navigation }) => {
  const { user: currentUser } = useAuth();
  const { horizontalPadding, contentWidth } = useResponsive();
  const { showToast } = useToast();

  const [query, setQuery] = useState<string>('');
  const debouncedQuery = useDebounce(query, 350);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [deleting, setDeleting] = useState<boolean>(false);

  const loadUsers = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const res = await adminService.users(debouncedQuery.trim() || undefined);
        if (res.success && res.data) {
          setUsers(res.data);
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

  useEffect(() => {
    void loadUsers(false);
  }, [loadUsers]);

  const handleToggleRole = async (target: User, nextRole: UserRole) => {
    if (target.role === nextRole) return;
    if (target.id === currentUser?.id) {
      showToast('You cannot change your own admin role.', 'error');
      return;
    }
    try {
      const res = await adminService.updateUser({ user_id: target.id, role: nextRole });
      if (res.success && res.data?.user) {
        setUsers((prev) => prev.map((u) => (u.id === target.id ? res.data.user : u)));
        showToast(`${target.full_name} is now ${nextRole}`, 'success');
      }
    } catch (err: unknown) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleToggleActive = async (target: User, activeVal: boolean) => {
    if (target.id === currentUser?.id) {
      showToast('You cannot deactivate your own account.', 'error');
      return;
    }
    try {
      const res = await adminService.updateUser({
        user_id: target.id,
        is_active: activeVal,
      });
      if (res.success && res.data?.user) {
        setUsers((prev) => prev.map((u) => (u.id === target.id ? res.data.user : u)));
        showToast(
          activeVal ? `${target.full_name} activated` : `${target.full_name} deactivated`,
          'info'
        );
      }
    } catch (err: unknown) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminService.deleteUser(deleteTarget.id);
      setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
      showToast('User deleted.', 'info');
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
        <View style={[styles.container, { maxWidth: Math.min(contentWidth, 640) }]}>
          <View style={[styles.header, { paddingHorizontal: horizontalPadding }]}>
            <IconButton icon="menu" onPress={() => navigation.openDrawer()} />
            <Text style={styles.title}>Manage Users</Text>
            <View style={{ width: 44 }} />
          </View>

          <View style={{ paddingHorizontal: horizontalPadding }}>
            <Input
              placeholder="Search name, email, or phone..."
              leftIcon="search-outline"
              value={query}
              onChangeText={setQuery}
            />
          </View>

          {loading ? (
            <LoadingView message="Loading users..." />
          ) : error ? (
            <View style={{ paddingHorizontal: horizontalPadding }}>
              <ErrorView message={error} onRetry={() => void loadUsers(false)} />
            </View>
          ) : (
            <FlatList
              data={users}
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
                  onRefresh={() => void loadUsers(true)}
                  tintColor={colors.primary}
                />
              }
              ListEmptyComponent={
                <EmptyState icon="people-outline" title="No users found" />
              }
              renderItem={({ item }) => {
                const isSelf = item.id === currentUser?.id;
                return (
                  <View style={[styles.card, shadow.card]}>
                    <View style={styles.topRow}>
                      <View style={styles.avatar}>
                        <Text style={styles.avatarText}>
                          {getInitials(item.full_name)}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.name}>
                          {item.full_name} {isSelf ? '(You)' : ''}
                        </Text>
                        <Text style={styles.email}>{item.email}</Text>
                        <Text style={styles.phone}>{item.phone}</Text>
                      </View>
                      {!isSelf && (
                        <Pressable
                          onPress={() => setDeleteTarget(item)}
                          style={styles.deleteBtn}
                          accessibilityLabel="Delete user"
                        >
                          <Ionicons name="trash-outline" size={18} color={colors.danger} />
                        </Pressable>
                      )}
                    </View>

                    <View style={styles.controlsRow}>
                      <View style={styles.roleChips}>
                        <Chip
                          label="Customer"
                          selected={item.role === 'customer'}
                          onPress={() => void handleToggleRole(item, 'customer')}
                        />
                        <Chip
                          label="Admin"
                          selected={item.role === 'admin'}
                          onPress={() => void handleToggleRole(item, 'admin')}
                        />
                      </View>
                      <View style={styles.activeWrap}>
                        <Text style={styles.activeLabel}>
                          {item.is_active ? 'Active' : 'Disabled'}
                        </Text>
                        <Switch
                          value={item.is_active}
                          disabled={isSelf}
                          onValueChange={(val) => void handleToggleActive(item, val)}
                          trackColor={{ false: colors.border, true: colors.accent }}
                          thumbColor={colors.white}
                        />
                      </View>
                    </View>
                  </View>
                );
              }}
            />
          )}
        </View>

        <ConfirmDialog
          visible={Boolean(deleteTarget)}
          title="Delete User"
          message={`Permanently delete ${deleteTarget?.full_name ?? 'this user'}?`}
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
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: 16,
    marginBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.surfaceMintCard,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: fontFamily.bold,
    fontSize: 15,
    color: colors.primary,
  },
  name: {
    fontFamily: fontFamily.bold,
    fontSize: 15,
    color: colors.text,
  },
  email: {
    fontFamily: fontFamily.regular,
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  phone: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
    color: colors.primary,
  },
  deleteBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceMuted,
    flexWrap: 'wrap',
    gap: 8,
  },
  roleChips: {
    flexDirection: 'row',
    gap: 8,
  },
  activeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  activeLabel: {
    fontFamily: fontFamily.medium,
    fontSize: 12.5,
    color: colors.textSecondary,
  },
});
