import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Ionicons } from '@expo/vector-icons';
import { extractErrorMessage, isApiError } from '@/api/client';
import { SocialAuthSection } from '@/components/auth/SocialAuthSection';
import { Button } from '@/components/ui/Button';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { IconButton } from '@/components/ui/IconButton';
import { FormInput } from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/context/ToastContext';
import { rootNavigationRef } from '@/navigation/RootNavigator';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow } from '@/theme/spacing';
import { AuthStackParamList } from '@/types/navigation';
import { LoginFormValues, loginSchema } from '@/utils/validation';
import { useResponsive } from '@/utils/responsive';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export const LoginScreen: React.FC<Props> = ({ navigation }) => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const { language, toggleLanguage, t } = useLanguage();
  const { contentWidth, horizontalPadding } = useResponsive();
  const [submitting, setSubmitting] = useState<boolean>(false);

  const { control, handleSubmit, setError, setValue } = useForm<LoginFormValues>({
    resolver: yupResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setSubmitting(true);
    try {
      const loggedUser = await login({
        email: values.email.trim(),
        password: values.password,
      });
      showToast(`Welcome back, ${loggedUser.full_name.split(' ')[0]}!`, 'success');
    } catch (err: unknown) {
      if (isApiError(err) && err.errors) {
        if (err.errors.email) setError('email', { message: err.errors.email });
        if (err.errors.password) setError('password', { message: err.errors.password });
      }
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (role: 'customer' | 'admin') => {
    if (role === 'admin') {
      setValue('email', 'admin@shoezone.com');
      setValue('password', 'Admin@123');
    } else {
      setValue('email', 'customer@shoezone.com');
      setValue('password', 'Customer@123');
    }
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.flex}
        >
          <ScrollView
            contentContainerStyle={[
              styles.scroll,
              { paddingHorizontal: horizontalPadding },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={[styles.inner, { maxWidth: Math.min(contentWidth, 460) }]}>
              <View style={styles.topActionsRow}>
                {rootNavigationRef.canGoBack() ? (
                  <IconButton
                    icon="close"
                    onPress={() => rootNavigationRef.goBack()}
                    accessibilityLabel="Continue as guest"
                  />
                ) : (
                  <View style={{ width: 44 }} />
                )}
                <Pressable
                  onPress={() => void toggleLanguage()}
                  style={[styles.langToggleBtn, shadow.card]}
                >
                  <Text style={styles.langToggleText}>
                    {language === 'en' ? 'አማርኛ' : 'English'}
                  </Text>
                </Pressable>
              </View>

              {/* Brand Header */}
              <View style={styles.brandBlock}>
                <View style={[styles.logoBadge, shadow.button]}>
                  <Ionicons name="footsteps" size={32} color={colors.white} />
                </View>
                <Text style={styles.brandTitle}>ShoeZone</Text>
                <Text style={styles.brandSubtitle}>
                  Step into comfort. Shop curated athletic & lifestyle footwear.
                </Text>
              </View>

              {/* Form Card */}
              <View style={[styles.card, shadow.card]}>
                <Text style={styles.cardTitle}>{t('signIn')}</Text>

                <FormInput
                  control={control}
                  name="email"
                  label="Email Address"
                  placeholder="you@example.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  leftIcon="mail-outline"
                />

                <FormInput
                  control={control}
                  name="password"
                  label="Password"
                  placeholder="Enter your password"
                  isPassword
                  leftIcon="lock-closed-outline"
                />

                <Pressable
                  onPress={() => navigation.navigate('ForgotPassword')}
                  style={styles.forgotLink}
                  hitSlop={8}
                >
                  <Text style={styles.forgotText}>Forgot Password?</Text>
                </Pressable>

                <Button
                  title={t('login')}
                  onPress={handleSubmit(onSubmit)}
                  loading={submitting}
                  fullWidth
                  icon="log-in-outline"
                />

                <SocialAuthSection />

                {/* Quick Demo Fill */}
                <View style={styles.demoBox}>
                  <Text style={styles.demoTitle}>Quick Demo Accounts:</Text>
                  <View style={styles.demoRow}>
                    <Pressable
                      onPress={() => fillDemo('customer')}
                      style={styles.demoChip}
                    >
                      <Text style={styles.demoChipText}>Customer Demo</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => fillDemo('admin')}
                      style={styles.demoChip}
                    >
                      <Text style={styles.demoChipText}>Admin Demo</Text>
                    </Pressable>
                  </View>
                </View>
              </View>

              {/* Register Link */}
              <View style={styles.footerRow}>
                <Text style={styles.footerText}>Don&apos;t have an account? </Text>
                <Pressable onPress={() => navigation.navigate('Register')} hitSlop={8}>
                  <Text style={styles.footerLink}>Register</Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 28,
  },
  inner: {
    width: '100%',
    alignSelf: 'center',
  },
  topActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  langToggleBtn: {
    backgroundColor: colors.white,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  langToggleText: {
    fontFamily: fontFamily.bold,
    fontSize: 12.5,
    color: colors.primary,
  },
  brandBlock: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoBadge: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  brandTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 32,
    color: colors.text,
    letterSpacing: -0.6,
  },
  brandSubtitle: {
    fontFamily: fontFamily.regular,
    fontSize: 13.5,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    maxWidth: 290,
  },
  card: {
    backgroundColor: 'rgba(255,255,255,0.88)',
    borderRadius: radius.xl,
    padding: 22,
  },
  cardTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 21,
    color: colors.text,
    marginBottom: 18,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginBottom: 18,
  },
  forgotText: {
    fontFamily: fontFamily.semibold,
    fontSize: 13,
    color: colors.primary,
  },
  demoBox: {
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    alignItems: 'center',
  },
  demoTitle: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  demoRow: {
    flexDirection: 'row',
    gap: 10,
  },
  demoChip: {
    backgroundColor: colors.surfaceMintCard,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  demoChipText: {
    fontFamily: fontFamily.semibold,
    fontSize: 12,
    color: colors.primary,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 22,
  },
  footerText: {
    fontFamily: fontFamily.regular,
    fontSize: 14,
    color: colors.textSecondary,
  },
  footerLink: {
    fontFamily: fontFamily.bold,
    fontSize: 14,
    color: colors.primary,
  },
});
