import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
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
import { ProfileStackParamList } from '@/types/navigation';
import { useResponsive } from '@/utils/responsive';
import { ChangePasswordFormValues, changePasswordSchema } from '@/utils/validation';

type Props = NativeStackScreenProps<ProfileStackParamList, 'ChangePassword'>;

export const ChangePasswordScreen: React.FC<Props> = ({ navigation }) => {
  const { showToast } = useToast();
  const { horizontalPadding, contentWidth } = useResponsive();
  const [submitting, setSubmitting] = useState<boolean>(false);

  const { control, handleSubmit, setError, reset } = useForm<ChangePasswordFormValues>({
    resolver: yupResolver(changePasswordSchema),
    defaultValues: {
      current_password: '',
      new_password: '',
      confirm_password: '',
    },
  });

  const onSubmit = async (values: ChangePasswordFormValues) => {
    setSubmitting(true);
    try {
      await authService.changePassword({
        current_password: values.current_password,
        new_password: values.new_password,
      });
      showToast('Password updated successfully!', 'success');
      reset();
      navigation.goBack();
    } catch (err: unknown) {
      if (isApiError(err) && err.errors) {
        if (err.errors.current_password) {
          setError('current_password', { message: err.errors.current_password });
        }
        if (err.errors.new_password) {
          setError('new_password', { message: err.errors.new_password });
        }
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
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: horizontalPadding, paddingBottom: 32 }}
          >
            <View style={[styles.centered, { maxWidth: Math.min(contentWidth, 480) }]}>
              <View style={styles.header}>
                <IconButton icon="chevron-back" onPress={() => navigation.goBack()} />
                <Text style={styles.title}>Change Password</Text>
                <View style={{ width: 44 }} />
              </View>

              <View style={[styles.card, shadow.card]}>
                <FormInput
                  control={control}
                  name="current_password"
                  label="Current Password"
                  placeholder="Enter current password"
                  isPassword
                  leftIcon="lock-open-outline"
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
                  loading={submitting}
                  onPress={handleSubmit(onSubmit)}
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
  centered: { width: '100%', alignSelf: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    marginBottom: 12,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: 20,
    color: colors.text,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: 20,
  },
});
