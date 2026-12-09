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
import { ForgotPasswordFormValues, forgotSchema } from '@/utils/validation';
import { useResponsive } from '@/utils/responsive';

type Props = NativeStackScreenProps<AuthStackParamList, 'ForgotPassword'>;

export const ForgotPasswordScreen: React.FC<Props> = ({ navigation }) => {
  const { showToast } = useToast();
  const { contentWidth, horizontalPadding } = useResponsive();
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState<string>('');

  const { control, handleSubmit, setError } = useForm<ForgotPasswordFormValues>({
    resolver: yupResolver(forgotSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setSubmitting(true);
    try {
      const res = await authService.forgotPassword(values.email.trim());
      if (res.success && res.data) {
        setDemoCode(res.data.demo_code);
        setSubmittedEmail(res.data.email);
        showToast(`Reset code generated: ${res.data.demo_code}`, 'success');
      }
    } catch (err: unknown) {
      if (isApiError(err) && err.errors?.email) {
        setError('email', { message: err.errors.email });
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

              <Text style={styles.title}>Forgot Password</Text>
              <Text style={styles.subtitle}>
                Enter your registered email to receive a 6-digit password reset code.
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

                <Button
                  title="Send Reset Code"
                  onPress={handleSubmit(onSubmit)}
                  loading={submitting}
                  fullWidth
                />

                {demoCode && (
                  <View style={styles.codeBox}>
                    <Text style={styles.codeLabel}>Demo Reset Code</Text>
                    <Text style={styles.codeValue}>{demoCode}</Text>
                    <Button
                      title="Continue to Reset Password"
                      onPress={() =>
                        navigation.navigate('ResetPassword', {
                          email: submittedEmail,
                          demoCode,
                        })
                      }
                      fullWidth
                      style={styles.continueBtn}
                    />
                  </View>
                )}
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
    lineHeight: 20,
    color: colors.textSecondary,
    marginTop: 6,
    marginBottom: 20,
  },
  card: {
    backgroundColor: 'rgba(255,255,255,0.88)',
    borderRadius: radius.xl,
    padding: 20,
  },
  codeBox: {
    marginTop: 18,
    padding: 16,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMintCard,
    alignItems: 'center',
  },
  codeLabel: {
    fontFamily: fontFamily.medium,
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  codeValue: {
    fontFamily: fontFamily.bold,
    fontSize: 28,
    color: colors.primary,
    letterSpacing: 6,
    marginVertical: 8,
  },
  continueBtn: {
    marginTop: 6,
  },
});
