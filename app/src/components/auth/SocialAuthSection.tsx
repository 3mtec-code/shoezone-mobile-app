import React, { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Ionicons } from '@expo/vector-icons';
import { extractErrorMessage } from '@/api/client';
import { authService } from '@/api/services/authService';
import { Button } from '@/components/ui/Button';
import { FormInput } from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/context/ToastContext';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow } from '@/theme/spacing';
import {
  GoogleAuthFormValues,
  googleAuthSchema,
  PhoneSendFormValues,
  phoneSendSchema,
  PhoneVerifyFormValues,
  phoneVerifySchema,
} from '@/utils/validation';

const googleIcon = require('../../../assets/google-g.png');

export const SocialAuthSection: React.FC = () => {
  const { loginWithGoogle, loginWithPhone } = useAuth();
  const { showToast } = useToast();
  const { t } = useLanguage();

  const [googleOpen, setGoogleOpen] = useState<boolean>(false);
  const [googleBusy, setGoogleBusy] = useState<boolean>(false);

  const [phoneOpen, setPhoneOpen] = useState<boolean>(false);
  const [phoneStep, setPhoneStep] = useState<'enter' | 'verify'>('enter');
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const [demoOtp, setDemoOtp] = useState<string>('');
  const [phoneBusy, setPhoneBusy] = useState<boolean>(false);

  const googleForm = useForm<GoogleAuthFormValues>({
    resolver: yupResolver(googleAuthSchema),
    defaultValues: {
      full_name: '',
      email: '',
    },
  });

  const phoneSendForm = useForm<PhoneSendFormValues>({
    resolver: yupResolver(phoneSendSchema),
    defaultValues: { phone: '' },
  });

  const phoneVerifyForm = useForm<PhoneVerifyFormValues>({
    resolver: yupResolver(phoneVerifySchema),
    defaultValues: { code: '', full_name: '' },
  });

  const handleGoogleSubmit = async (values: GoogleAuthFormValues) => {
    setGoogleBusy(true);
    try {
      const user = await loginWithGoogle(values.email.trim(), values.full_name.trim());
      setGoogleOpen(false);
      showToast(`Signed in as ${user.full_name}`, 'success');
    } catch (err: unknown) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setGoogleBusy(false);
    }
  };

  const quickPickGoogle = async (email: string, fullName: string) => {
    setGoogleBusy(true);
    try {
      const user = await loginWithGoogle(email, fullName);
      setGoogleOpen(false);
      showToast(`Signed in as ${user.full_name}`, 'success');
    } catch (err: unknown) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setGoogleBusy(false);
    }
  };

  const openPhoneModal = () => {
    setPhoneStep('enter');
    setDemoOtp('');
    phoneSendForm.reset({ phone: '' });
    phoneVerifyForm.reset({ code: '', full_name: '' });
    setPhoneOpen(true);
  };

  const handleSendOtp = async (values: PhoneSendFormValues) => {
    setPhoneBusy(true);
    try {
      const cleanPhone = values.phone.trim();
      const res = await authService.sendPhoneOtp(cleanPhone);
      if (res.success && res.data) {
        setPhoneNumber(res.data.phone);
        setDemoOtp(res.data.demo_code);
        phoneVerifyForm.setValue('code', res.data.demo_code);
        setPhoneStep('verify');
        showToast(`OTP code sent: ${res.data.demo_code}`, 'info');
      }
    } catch (err: unknown) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setPhoneBusy(false);
    }
  };

  const handleVerifyOtp = async (values: PhoneVerifyFormValues) => {
    setPhoneBusy(true);
    try {
      const user = await loginWithPhone(
        phoneNumber,
        values.code.trim(),
        values.full_name.trim() || undefined
      );
      setPhoneOpen(false);
      showToast(`Welcome, ${user.full_name}!`, 'success');
    } catch (err: unknown) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setPhoneBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Divider */}
      <View style={styles.dividerRow}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>or continue with</Text>
        <View style={styles.dividerLine} />
      </View>

      {/* Continue with Google */}
      <Pressable
        onPress={() => setGoogleOpen(true)}
        style={({ pressed }) => [
          styles.socialBtn,
          shadow.card,
          pressed && styles.socialBtnPressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel="Continue with Google"
      >
        <View style={styles.googleIconWrap}>
          <Image source={googleIcon} style={styles.googleIcon} resizeMode="contain" />
        </View>
        <Text style={styles.socialBtnText}>{t('continueGoogle')}</Text>
      </Pressable>

      {/* Continue with Phone */}
      <Pressable
        onPress={openPhoneModal}
        style={({ pressed }) => [
          styles.socialBtn,
          shadow.card,
          pressed && styles.socialBtnPressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel="Continue with Phone"
      >
        <View style={styles.phoneIconWrap}>
          <Ionicons name="call" size={18} color={colors.white} />
        </View>
        <Text style={styles.socialBtnText}>{t('continuePhone')}</Text>
      </Pressable>

      {/* Google Account Modal */}
      <Modal
        visible={googleOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setGoogleOpen(false)}
        statusBarTranslucent
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <Pressable style={styles.backdropPress} onPress={() => setGoogleOpen(false)}>
            <Pressable style={[styles.modalCard, shadow.floating]} onPress={() => {}}>
              <View style={styles.modalHeader}>
                <Image source={googleIcon} style={styles.modalGoogleLogo} resizeMode="contain" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>Continue with Google</Text>
                  <Text style={styles.modalSub}>Choose an account or enter your Gmail</Text>
                </View>
                <Pressable onPress={() => setGoogleOpen(false)} hitSlop={8}>
                  <Ionicons name="close" size={22} color={colors.textSecondary} />
                </Pressable>
              </View>

              {/* Quick Google Account Option */}
              <Pressable
                disabled={googleBusy}
                onPress={() => void quickPickGoogle('abebe.runner@gmail.com', 'Abebe Runner')}
                style={({ pressed }) => [
                  styles.accountPill,
                  pressed && { backgroundColor: colors.surfaceMintCard },
                ]}
              >
                <View style={styles.accountAvatar}>
                  <Text style={styles.accountAvatarText}>AR</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.accountName}>Abebe Runner</Text>
                  <Text style={styles.accountEmail}>abebe.runner@gmail.com</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.primary} />
              </Pressable>

              <Text style={styles.orCustom}>Or enter another Google account:</Text>

              <FormInput
                control={googleForm.control}
                name="full_name"
                label="Full Name"
                placeholder="Your name"
                leftIcon="person-outline"
              />
              <FormInput
                control={googleForm.control}
                name="email"
                label="Google Email"
                placeholder="name@gmail.com"
                keyboardType="email-address"
                autoCapitalize="none"
                leftIcon="mail-outline"
              />
              <Button
                title="Sign In with Google"
                loading={googleBusy}
                onPress={googleForm.handleSubmit(handleGoogleSubmit)}
                fullWidth
              />
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      {/* Phone OTP Modal */}
      <Modal
        visible={phoneOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPhoneOpen(false)}
        statusBarTranslucent
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <Pressable style={styles.backdropPress} onPress={() => setPhoneOpen(false)}>
            <Pressable style={[styles.modalCard, shadow.floating]} onPress={() => {}}>
              <View style={styles.modalHeader}>
                <View style={styles.phoneModalBadge}>
                  <Ionicons name="call" size={20} color={colors.white} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>Continue with Phone</Text>
                  <Text style={styles.modalSub}>
                    {phoneStep === 'enter'
                      ? 'We will generate a 6-digit verification code'
                      : `Enter the 6-digit code for ${phoneNumber}`}
                  </Text>
                </View>
                <Pressable onPress={() => setPhoneOpen(false)} hitSlop={8}>
                  <Ionicons name="close" size={22} color={colors.textSecondary} />
                </Pressable>
              </View>

              {phoneStep === 'enter' ? (
                <>
                  <FormInput
                    control={phoneSendForm.control}
                    name="phone"
                    label="Phone Number"
                    placeholder="+251911234567"
                    keyboardType="phone-pad"
                    leftIcon="call-outline"
                  />
                  <Button
                    title="Send Verification Code"
                    loading={phoneBusy}
                    onPress={phoneSendForm.handleSubmit(handleSendOtp)}
                    fullWidth
                  />
                </>
              ) : (
                <>
                  {Boolean(demoOtp) && (
                    <View style={styles.otpBanner}>
                      <Text style={styles.otpBannerLabel}>Demo Verification Code:</Text>
                      <Text style={styles.otpBannerCode}>{demoOtp}</Text>
                    </View>
                  )}
                  <FormInput
                    control={phoneVerifyForm.control}
                    name="code"
                    label="6-Digit Code"
                    placeholder="123456"
                    keyboardType="number-pad"
                    maxLength={6}
                    leftIcon="key-outline"
                  />
                  <FormInput
                    control={phoneVerifyForm.control}
                    name="full_name"
                    label="Full Name (for new accounts)"
                    placeholder="Optional if already registered"
                    leftIcon="person-outline"
                  />
                  <Button
                    title="Verify & Continue"
                    loading={phoneBusy}
                    onPress={phoneVerifyForm.handleSubmit(handleVerifyOtp)}
                    fullWidth
                  />
                  <Pressable
                    onPress={() => setPhoneStep('enter')}
                    style={styles.changePhoneLink}
                  >
                    <Text style={styles.changePhoneText}>Use a different phone number</Text>
                  </Pressable>
                </>
              )}
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 18,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    fontFamily: fontFamily.medium,
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  socialBtn: {
    height: 50,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 10,
    paddingHorizontal: 16,
  },
  socialBtnPressed: {
    opacity: 0.88,
    backgroundColor: colors.surfaceSoft,
    transform: [{ scale: 0.99 }],
  },
  googleIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleIcon: {
    width: 22,
    height: 22,
  },
  phoneIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  socialBtnText: {
    fontFamily: fontFamily.semibold,
    fontSize: 14.5,
    color: colors.text,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
  },
  backdropPress: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: 20,
    maxWidth: 420,
    width: '100%',
    alignSelf: 'center',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  modalGoogleLogo: {
    width: 34,
    height: 34,
  },
  phoneModalBadge: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 17,
    color: colors.text,
  },
  modalSub: {
    fontFamily: fontFamily.regular,
    fontSize: 12.5,
    color: colors.textSecondary,
    marginTop: 1,
  },
  accountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSoft,
    marginBottom: 14,
  },
  accountAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountAvatarText: {
    fontFamily: fontFamily.bold,
    fontSize: 13.5,
    color: colors.white,
  },
  accountName: {
    fontFamily: fontFamily.semibold,
    fontSize: 14,
    color: colors.text,
  },
  accountEmail: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  orCustom: {
    fontFamily: fontFamily.medium,
    fontSize: 12.5,
    color: colors.textSecondary,
    marginBottom: 10,
  },
  otpBanner: {
    backgroundColor: colors.surfaceMintCard,
    borderRadius: radius.md,
    padding: 12,
    alignItems: 'center',
    marginBottom: 14,
  },
  otpBannerLabel: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  otpBannerCode: {
    fontFamily: fontFamily.bold,
    fontSize: 22,
    color: colors.primary,
    letterSpacing: 5,
    marginTop: 2,
  },
  changePhoneLink: {
    alignItems: 'center',
    marginTop: 12,
  },
  changePhoneText: {
    fontFamily: fontFamily.semibold,
    fontSize: 13,
    color: colors.primary,
  },
});
