import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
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
import { authService } from '@/api/services/authService';
import { Button } from '@/components/ui/Button';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { IconButton } from '@/components/ui/IconButton';
import { FormInput } from '@/components/ui/Input';
import { useToast } from '@/context/ToastContext';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow } from '@/theme/spacing';
import { AuthStackParamList } from '@/types/navigation';
import { ResetPasswordFormValues, resetSchema } from '@/utils/validation';
import { useResponsive } from '@/utils/responsive';

type Props = NativeStackScreenProps<AuthStackParamList, 'ResetPassword'>;

export const ResetPasswordScreen: React.FC<Props> = ({ navigation, route }) => {
  const { showToast } = useToast();
  const { contentWidth, horizontalPadding } = useResponsive();
  const [submitting, setSubmitting] = useState<boolean>(false);

  const { control, handleSubmit, setError } = useForm<ResetPasswordFormValues>({
    resolver: yupResolver(resetSchema),
    defaultValues: {
      email: route.params?.email ?? '',
      code: route.params?.demoCode ?? '',
      new_password: '',
      confirm_password: '',
    },
  });

  const onSubmit = async (values: ResetPasswordFormValues) => {
    setSubmitting(true);
    try {
      await authService.resetPassword({
        email: values.email.trim(),
        code: values.code.trim(),
        new_password: values.new_password,
      });
      showToast('Password reset! Sign in with your new password.', 'success');
      navigation.navigate('Login');
    } catch (err: unknown) {
      if (isApiError(err) && err.errors) {
        if (err.errors.email) setError('email', { message: err.errors.email });
        if (err.errors.code) setError('code', { message: err.errors.code });
        if (err.errors.new_password) setError('new_password', { message: err.errors.new_password });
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
          >
            <View style={[styles.inner, { maxWidth: Math.min(contentWidth, 460) }]}>
              <View style={styles.topBar}>
                <IconButton icon="chevron-back" onPress={() => navigation.goBack()} />
              </View>

              <Text style={styles.title}>Reset Password</Text>
              <Text style={styles.subtitle}>
                Enter the 6-digit code and choose a new secure password.
              </Text>

              <View style={[styles.card, shadow.card]}>
                <FormInput
                  control={control}
                  name="email"
                  label="Email Address"
                  placeholder="you@example.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  leftIcon="mail-outline"
                />

                <FormInput
                  control={control}
                  name="code"
                  label="6-Digit Reset Code"
                  placeholder="123456"
                  keyboardType="number-pad"
                  maxLength={6}
                  leftIcon="key-outline"
                />

                <FormInput
                  control={control}
                  name="new_password"
                  label="New Password"
                  placeholder="Min 8 chars, letter & number"
                  isPassword
                  leftIcon="lock-closed-outline"
                />

                <FormInput
                  control={control}
                  name="confirm_password"
                  label="Confirm New Password"
                  placeholder="Re-enter new password"
                  isPassword
                  leftIcon="shield-checkmark-outline"
                />

                <Button
                  title="Update Password"
                  onPress={handleSubmit(onSubmit)}
                  loading={submitting}
                  fullWidth
                />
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
    marginTop: 6,
    marginBottom: 20,
  },
  card: {
    backgroundColor: 'rgba(255,255,255,0.88)',
    borderRadius: radius.xl,
    padding: 20,
  },
});
