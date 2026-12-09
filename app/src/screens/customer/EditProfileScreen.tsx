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
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow } from '@/theme/spacing';
import { ProfileStackParamList } from '@/types/navigation';
import { useResponsive } from '@/utils/responsive';
import { ProfileFormValues, profileSchema } from '@/utils/validation';

type Props = NativeStackScreenProps<ProfileStackParamList, 'EditProfile'>;

export const EditProfileScreen: React.FC<Props> = ({ navigation }) => {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();
  const { horizontalPadding, contentWidth } = useResponsive();
  const [submitting, setSubmitting] = useState<boolean>(false);

  const { control, handleSubmit, setError } = useForm<ProfileFormValues>({
    resolver: yupResolver(profileSchema),
    defaultValues: {
      full_name: user?.full_name ?? '',
      email: user?.email ?? '',
      phone: user?.phone ?? '',
    },
  });

  const onSubmit = async (values: ProfileFormValues) => {
    setSubmitting(true);
    try {
      const res = await authService.updateProfile({
        full_name: values.full_name.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
      });
      if (res.success && res.data?.user) {
        updateUser(res.data.user);
      }
      showToast('Profile updated!', 'success');
      navigation.goBack();
    } catch (err: unknown) {
      if (isApiError(err) && err.errors) {
        if (err.errors.full_name) setError('full_name', { message: err.errors.full_name });
        if (err.errors.email) setError('email', { message: err.errors.email });
        if (err.errors.phone) setError('phone', { message: err.errors.phone });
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
                <Text style={styles.title}>Edit Profile</Text>
                <View style={{ width: 44 }} />
              </View>

              <View style={[styles.card, shadow.card]}>
                <FormInput
                  control={control}
                  name="full_name"
                  label="Full Name"
                  leftIcon="person-outline"
                />
                <FormInput
                  control={control}
                  name="email"
                  label="Email Address"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  leftIcon="mail-outline"
                />
                <FormInput
                  control={control}
                  name="phone"
                  label="Phone Number"
                  keyboardType="phone-pad"
                  leftIcon="call-outline"
                />
                <Button
                  title="Save Changes"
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
