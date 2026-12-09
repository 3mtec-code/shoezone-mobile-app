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
import { orderService } from '@/api/services/orderService';
import { Coordinates, OpenStreetMapPicker } from '@/components/map/OpenStreetMapPicker';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { IconButton } from '@/components/ui/IconButton';
import { FormInput, Input } from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useLanguage } from '@/context/LanguageContext';
import { useNotifications } from '@/context/NotificationContext';
import { useToast } from '@/context/ToastContext';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow } from '@/theme/spacing';
import { PaymentMethod } from '@/types/models';
import { CartStackParamList } from '@/types/navigation';
import { formatPrice } from '@/utils/format';
import { useResponsive } from '@/utils/responsive';
import { CheckoutFormValues, checkoutSchema } from '@/utils/validation';

type Props = NativeStackScreenProps<CartStackParamList, 'Checkout'>;

export const CheckoutScreen: React.FC<Props> = ({ navigation }) => {
  const { user } = useAuth();
  const { items, subtotal, deliveryFee, total, loadCart } = useCart();
  const { refreshUnreadCount } = useNotifications();
  const { showToast } = useToast();
  const { t } = useLanguage();
  const { horizontalPadding, contentWidth } = useResponsive();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [transactionRef, setTransactionRef] = useState<string>('');
  const [txError, setTxError] = useState<string | undefined>(undefined);
  const [coords, setCoords] = useState<Coordinates>({
    latitude: 9.0054,
    longitude: 38.7636,
  });
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [placedOrderId, setPlacedOrderId] = useState<number | null>(null);

  const { control, handleSubmit, setError, setValue } = useForm<CheckoutFormValues>({
    resolver: yupResolver(checkoutSchema),
    defaultValues: {
      shipping_address: '',
      phone: user?.phone ?? '',
    },
  });

  const handleSelectMapLocation = (nextCoords: Coordinates, resolvedAddress?: string) => {
    setCoords(nextCoords);
    if (resolvedAddress) {
      setValue('shipping_address', resolvedAddress, { shouldValidate: true });
    }
  };

  const onSubmit = async (values: CheckoutFormValues) => {
    if (items.length === 0) {
      showToast('Your cart is empty.', 'error');
      return;
    }
    if (paymentMethod === 'telebirr' && transactionRef.trim().length < 4) {
      setTxError('Enter your Telebirr transaction reference ID (min 4 characters)');
      showToast('Please enter your Telebirr transaction reference ID.', 'error');
      return;
    }
    setTxError(undefined);
    setSubmitting(true);
    try {
      const res = await orderService.create({
        shipping_address: values.shipping_address.trim(),
        phone: values.phone.trim(),
        payment_method: paymentMethod,
        transaction_ref: paymentMethod === 'telebirr' ? transactionRef.trim() : undefined,
        latitude: coords.latitude,
        longitude: coords.longitude,
      });
      await loadCart();
      await refreshUnreadCount();
      if (res.success && res.data) {
        setPlacedOrderId(res.data.order_id);
      }
    } catch (err: unknown) {
      if (isApiError(err) && err.errors) {
        if (err.errors.shipping_address) {
          setError('shipping_address', { message: err.errors.shipping_address });
        }
        if (err.errors.phone) {
          setError('phone', { message: err.errors.phone });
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
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              paddingHorizontal: horizontalPadding,
              paddingBottom: 32,
            }}
          >
            <View style={[styles.centered, { maxWidth: Math.min(contentWidth, 540) }]}>
              <View style={styles.header}>
                <IconButton icon="chevron-back" onPress={() => navigation.goBack()} />
                <Text style={styles.title}>{t('checkout')}</Text>
                <View style={{ width: 44 }} />
              </View>

              {/* Shipping Info */}
              <View style={[styles.card, shadow.card]}>
                <Text style={styles.sectionTitle}>{t('deliveryDetails')}</Text>
                <FormInput
                  control={control}
                  name="shipping_address"
                  label={t('deliveryAddress')}
                  placeholder="Bole Medhanialem, Addis Ababa"
                  leftIcon="location-outline"
                  multiline
                />
                <FormInput
                  control={control}
                  name="phone"
                  label={t('contactPhone')}
                  placeholder="+251911234567"
                  keyboardType="phone-pad"
                  leftIcon="call-outline"
                  containerStyle={{ marginBottom: 4 }}
                />
                <OpenStreetMapPicker
                  latitude={coords.latitude}
                  longitude={coords.longitude}
                  editable
                  height={200}
                  onSelectLocation={handleSelectMapLocation}
                />
              </View>

              {/* Payment Method */}
              <View style={[styles.card, shadow.card]}>
                <Text style={styles.sectionTitle}>{t('paymentMethod')}</Text>

                {(
                  [
                    {
                      key: 'cod' as PaymentMethod,
                      title: t('cashOnDelivery'),
                      subtitle: t('codSub'),
                      icon: 'cash-outline' as const,
                    },
                    {
                      key: 'telebirr' as PaymentMethod,
                      title: t('telebirr'),
                      subtitle: t('telebirrSub'),
                      icon: 'phone-portrait-outline' as const,
                    },
                  ] as const
                ).map((method) => {
                  const selected = paymentMethod === method.key;
                  return (
                    <Pressable
                      key={method.key}
                      onPress={() => {
                        setPaymentMethod(method.key);
                        setTxError(undefined);
                      }}
                      style={[
                        styles.paymentCard,
                        selected && styles.paymentCardSelected,
                      ]}
                    >
                      <View
                        style={[
                          styles.payIconWrap,
                          selected && { backgroundColor: colors.primary },
                        ]}
                      >
                        <Ionicons
                          name={method.icon}
                          size={20}
                          color={selected ? colors.white : colors.primary}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.payTitle}>{method.title}</Text>
                        <Text style={styles.paySub}>{method.subtitle}</Text>
                      </View>
                      <Ionicons
                        name={selected ? 'radio-button-on' : 'radio-button-off'}
                        size={22}
                        color={selected ? colors.primary : colors.textMuted}
                      />
                    </Pressable>
                  );
                })}

                {paymentMethod === 'telebirr' && (
                  <View style={styles.telebirrBox}>
                    <Text style={styles.telebirrInfo}>
                      Send {formatPrice(total)} to ShoeZone Telebirr:{' '}
                      <Text style={{ fontFamily: fontFamily.bold }}>0911-000-001</Text>, then enter your receipt reference below:
                    </Text>
                    <Input
                      label="Telebirr Transaction Reference"
                      placeholder="e.g. TXN83920145"
                      value={transactionRef}
                      onChangeText={(val) => {
                        setTransactionRef(val);
                        if (txError) setTxError(undefined);
                      }}
                      error={txError}
                      leftIcon="receipt-outline"
                      containerStyle={{ marginBottom: 0 }}
                    />
                  </View>
                )}
              </View>

              {/* Summary */}
              <View style={[styles.card, shadow.card]}>
                <Text style={styles.sectionTitle}>{t('orderSummary')}</Text>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Items ({items.length})</Text>
                  <Text style={styles.summaryVal}>{formatPrice(subtotal)}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>{t('deliveryFee')}</Text>
                  <Text style={styles.summaryVal}>{formatPrice(deliveryFee)}</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.summaryRow}>
                  <Text style={styles.totalLabel}>{t('totalPayable')}</Text>
                  <Text style={styles.totalVal}>{formatPrice(total)}</Text>
                </View>
              </View>

              <Button
                title={t('placeOrder')}
                icon="checkmark-circle-outline"
                loading={submitting}
                onPress={handleSubmit(onSubmit)}
                fullWidth
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>

        <ConfirmDialog
          visible={placedOrderId !== null}
          title="Order Placed!"
          message={`Your order #${placedOrderId ?? ''} has been placed successfully. Track its progress in My Orders.`}
          confirmLabel="View Orders"
          cancelLabel="Keep Shopping"
          onConfirm={() => {
            setPlacedOrderId(null);
            navigation.replace('Orders');
          }}
          onCancel={() => {
            setPlacedOrderId(null);
            navigation.popToTop();
          }}
        />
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
    marginBottom: 8,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: 20,
    color: colors.text,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: 18,
    marginBottom: 14,
  },
  sectionTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 16.5,
    color: colors.text,
    marginBottom: 12,
  },
  paymentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSoft,
    marginBottom: 10,
  },
  paymentCardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceMintCard,
  },
  payIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payTitle: {
    fontFamily: fontFamily.semibold,
    fontSize: 14.5,
    color: colors.text,
  },
  paySub: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  telebirrBox: {
    backgroundColor: colors.surfaceSoft,
    borderRadius: radius.md,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 4,
    gap: 10,
  },
  telebirrInfo: {
    fontFamily: fontFamily.regular,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.text,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    fontFamily: fontFamily.regular,
    fontSize: 14,
    color: colors.textSecondary,
  },
  summaryVal: {
    fontFamily: fontFamily.semibold,
    fontSize: 14,
    color: colors.text,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 10,
  },
  totalLabel: {
    fontFamily: fontFamily.bold,
    fontSize: 16,
    color: colors.text,
  },
  totalVal: {
    fontFamily: fontFamily.bold,
    fontSize: 20,
    color: colors.primary,
  },
});
