import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useNotifications } from '@/context/NotificationContext';
import { navigateToAuth } from '@/navigation/RootNavigator';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow, spacing } from '@/theme/spacing';
import { ProfileStackParamList } from '@/types/navigation';
import { getInitials } from '@/utils/format';
import { useResponsive } from '@/utils/responsive';

type Props = NativeStackScreenProps<ProfileStackParamList, 'ProfileMain'>;

export const ProfileScreen: React.FC<Props> = ({ navigation }) => {
  const { user, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const { language, setLanguage, t } = useLanguage();
  const { horizontalPadding, contentWidth } = useResponsive();
  const [confirmLogout, setConfirmLogout] = useState<boolean>(false);
  const [loggingOut, setLoggingOut] = useState<boolean>(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
      setConfirmLogout(false);
    }
  };

  const menuItems = [
    {
      label: t('myOrders'),
      subtitle: 'Track and manage your shoe orders',
      icon: 'receipt-outline' as const,
      onPress: () => navigation.navigate('Orders'),
    },
    {
      label: t('editProfile'),
      subtitle: 'Update your name, email & phone',
      icon: 'person-outline' as const,
      onPress: () => navigation.navigate('EditProfile'),
    },
    {
      label: t('changePassword'),
      subtitle: 'Keep your account secure',
      icon: 'lock-closed-outline' as const,
      onPress: () => navigation.navigate('ChangePassword'),
    },
    {
      label: t('notifications'),
      subtitle: unreadCount > 0 ? `${unreadCount} unread updates` : 'Order & stock alerts',
      icon: 'notifications-outline' as const,
      badge: unreadCount,
      onPress: () => navigation.navigate('Notifications'),
    },
  ];

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: horizontalPadding,
            paddingBottom: spacing.tabBarClearance,
          }}
        >
          <View style={[styles.centered, { maxWidth: Math.min(contentWidth, 560) }]}>
            <Text style={styles.screenTitle}>{t('myProfile')}</Text>

            {/* Language Switcher (English / Amharic) */}
            <View style={[styles.langCard, shadow.card]}>
              <View style={styles.langHeader}>
                <Ionicons name="language-outline" size={20} color={colors.primary} />
                <Text style={styles.langTitle}>{t('languageLabel')}</Text>
              </View>
              <View style={styles.langChips}>
                <Chip
                  label={t('english')}
                  selected={language === 'en'}
                  onPress={() => void setLanguage('en')}
                />
                <Chip
                  label={t('amharic')}
                  selected={language === 'am'}
                  onPress={() => void setLanguage('am')}
                />
              </View>
            </View>

            {!user ? (
              <View style={[styles.guestCard, shadow.card]}>
                <View style={[styles.avatar, shadow.button]}>
                  <Ionicons name="person-outline" size={28} color={colors.white} />
                </View>
                <Text style={styles.guestTitle}>{t('guestShopper')}</Text>
                <Text style={styles.guestSub}>{t('guestPrompt')}</Text>
                <Button
                  title={t('signInRegister')}
                  icon="log-in-outline"
                  onPress={navigateToAuth}
                  fullWidth
                />
              </View>
            ) : (
              <>
                {/* User Card */}
                <View style={[styles.userCard, shadow.card]}>
                  <View style={[styles.avatar, shadow.button]}>
                    <Text style={styles.avatarText}>
                      {getInitials(user.full_name)}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name}>{user.full_name}</Text>
                    <Text style={styles.email}>{user.email}</Text>
                    <Text style={styles.phone}>{user.phone}</Text>
                  </View>
                </View>

                {/* Menu Card */}
                <View style={[styles.menuCard, shadow.card]}>
                  {menuItems.map((item, idx) => (
                    <Pressable
                      key={item.label}
                      onPress={item.onPress}
                      style={({ pressed }) => [
                        styles.menuRow,
                        idx < menuItems.length - 1 && styles.menuBorder,
                        pressed && { backgroundColor: colors.surfaceSoft },
                      ]}
                    >
                      <View style={styles.menuIconWrap}>
                        <Ionicons name={item.icon} size={20} color={colors.primary} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.menuTitle}>{item.label}</Text>
                        <Text style={styles.menuSub}>{item.subtitle}</Text>
                      </View>
                      {Boolean(item.badge && item.badge > 0) && (
                        <View style={styles.badge}>
                          <Text style={styles.badgeText}>{item.badge}</Text>
                        </View>
                      )}
                      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                    </Pressable>
                  ))}
                </View>

                {/* Logout Button */}
                <Pressable
                  onPress={() => setConfirmLogout(true)}
                  style={({ pressed }) => [
                    styles.logoutCard,
                    shadow.card,
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <View style={styles.logoutIcon}>
                    <Ionicons name="log-out-outline" size={20} color={colors.danger} />
                  </View>
                  <Text style={styles.logoutText}>{t('logout')}</Text>
                </Pressable>
              </>
            )}
          </View>
        </ScrollView>

        <ConfirmDialog
          visible={confirmLogout}
          title="Log Out"
          message="Are you sure you want to log out of ShoeZone?"
          confirmLabel="Log Out"
          destructive
          loading={loggingOut}
          onConfirm={() => void handleLogout()}
          onCancel={() => setConfirmLogout(false)}
        />
      </SafeAreaView>
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  centered: { width: '100%', alignSelf: 'center' },
  screenTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 25,
    color: colors.text,
    paddingTop: 10,
    paddingBottom: 16,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: 18,
    gap: 14,
    marginBottom: 16,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: fontFamily.bold,
    fontSize: 22,
    color: colors.white,
  },
  name: {
    fontFamily: fontFamily.bold,
    fontSize: 18,
    color: colors.text,
  },
  email: {
    fontFamily: fontFamily.regular,
    fontSize: 13.5,
    color: colors.textSecondary,
    marginTop: 2,
  },
  phone: {
    fontFamily: fontFamily.medium,
    fontSize: 13,
    color: colors.primary,
    marginTop: 2,
  },
  menuCard: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    overflow: 'hidden',
    marginBottom: 16,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  menuBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
  },
  menuIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.surfaceMintCard,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTitle: {
    fontFamily: fontFamily.semibold,
    fontSize: 15,
    color: colors.text,
  },
  menuSub: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  badge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  badgeText: {
    fontFamily: fontFamily.bold,
    fontSize: 11,
    color: colors.white,
  },
  logoutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: 16,
    gap: 12,
  },
  logoutIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: {
    fontFamily: fontFamily.bold,
    fontSize: 15,
    color: colors.danger,
  },
  guestCard: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  guestTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 19,
    color: colors.text,
    marginTop: 4,
  },
  guestSub: {
    fontFamily: fontFamily.regular,
    fontSize: 13.5,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 8,
  },
  langCard: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: 16,
    marginBottom: 14,
  },
  langHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  langTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 15,
    color: colors.text,
  },
  langChips: {
    flexDirection: 'row',
    gap: 10,
  },
});
