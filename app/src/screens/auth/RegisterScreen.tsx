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
import { extractErrorMessage, isApiError } from '@/api/client';
import { SocialAuthSection } from '@/components/auth/SocialAuthSection';
import { Button } from '@/components/ui/Button';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { IconButton } from '@/components/ui/IconButton';
import { FormInput } from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow } from '@/theme/spacing';
import { AuthStackParamList } from '@/types/navigation';
import { RegisterFormValues, registerSchema } from '@/utils/validation';
import { useResponsive } from '@/utils/responsive';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

export const RegisterScreen: React.FC<Props> = ({ navigation }) => {
  const { register } = useAuth();
  const { showToast } = useToast();
  const { contentWidth, horizontalPadding } = useResponsive();
  const [submitting, setSubmitting] = useState<boolean>(false);

  const { control, handleSubmit, setError } = useForm<RegisterFormValues>({
    resolver: yupResolver(registerSchema),
    defaultValues: {
      full_name: '',
      email: '',
      phone: '',
      password: '',
      confirm_password: '',
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setSubmitting(true);
    try {
      await register({
        full_name: values.full_name.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        password: values.password,
      });
      showToast('Account created! Please sign in.', 'success');
      navigation.replace('Login');
    } catch (err: unknown) {
      if (isApiError(err) && err.errors) {
        if (err.errors.full_name) setError('full_name', { message: err.errors.full_name });
        if (err.errors.email) setError('email', { message: err.errors.email });
        if (err.errors.phone) setError('phone', { message: err.errors.phone });
        if (err.errors.password) setError('password', { message: err.errors.password });
      }
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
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
              <View style={styles.topBar}>
                <IconButton icon="chevron-back" onPress={() => navigation.goBack()} />
              </View>

              <Text style={styles.title}>Create Account</Text>
              <Text style={styles.subtitle}>
                Join ShoeZone for fast checkout and order tracking.
              </Text>

              <View style={[styles.card, shadow.card]}>
                <FormInput
                  control={control}
                  name="full_name"
                  label="Full Name"
                  placeholder="Abebe Kebede"
                  leftIcon="person-outline"
                />

                <FormInput
                  control={control}
                  name="email"
                  label="Email Address"
                  placeholder="abebe@example.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  leftIcon="mail-outline"
                />

                <FormInput
                  control={control}
                  name="phone"
                  label="Phone Number"
                  placeholder="+251911234567"
                  keyboardType="phone-pad"
                  leftIcon="call-outline"
                />

                <FormInput
                  control={control}
                  name="password"
                  label="Password"
                  placeholder="Min 8 chars, letter & number"
                  isPassword
                  leftIcon="lock-closed-outline"
                />

                <FormInput
                  control={control}
                  name="confirm_password"
                  label="Confirm Password"
                  placeholder="Re-enter your password"
                  isPassword
                  leftIcon="shield-checkmark-outline"
                />

                <Button
                  title="Create Account"
                  onPress={handleSubmit(onSubmit)}
                  loading={submitting}
                  fullWidth
                  style={styles.submitBtn}
                />

                <SocialAuthSection />
              </View>

              <View style={styles.footerRow}>
                <Text style={styles.footerText}>Already have an account? </Text>
                <Pressable onPress={() => navigation.navigate('Login')} hitSlop={8}>
                  <Text style={styles.footerLink}>Login</Text>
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
    paddingVertical: 16,
  },
  inner: {
    width: '100%',
    alignSelf: 'center',
  },
  topBar: {
    marginBottom: 16,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: 28,
    color: colors.text,
  },
  subtitle: {
    fontFamily: fontFamily.regular,
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: 20,
  },
  card: {
    backgroundColor: 'rgba(255,255,255,0.88)',
    borderRadius: radius.xl,
    padding: 20,
  },
  submitBtn: {
    marginTop: 6,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 12,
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
