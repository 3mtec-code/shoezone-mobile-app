import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Ionicons } from '@expo/vector-icons';
import { extractErrorMessage } from '@/api/client';
import { categoryService } from '@/api/services/categoryService';
import { ColorUploadInput, productService } from '@/api/services/productService';
import { LoadingView } from '@/components/common/LoadingView';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { IconButton } from '@/components/ui/IconButton';
import { FormInput, Input } from '@/components/ui/Input';
import { useToast } from '@/context/ToastContext';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow } from '@/theme/spacing';
import { Category, ProductGender } from '@/types/models';
import { AdminProductsStackParamList } from '@/types/navigation';
import { useResponsive } from '@/utils/responsive';
import { ProductFormValues, productSchema } from '@/utils/validation';

type Props = NativeStackScreenProps<AdminProductsStackParamList, 'ProductForm'>;

const HEX_SWATCHES = ['#0F4D3A', '#34C38F', '#1C2422', '#F4F7F5', '#5EA8E6', '#C97B36', '#E04F5F'];
const GENDERS: ProductGender[] = ['men', 'women', 'unisex'];
const SHOE_TYPES = ['running', 'trail', 'casual', 'formal'];
const PRESET_SIZES = ['6', '6.5', '7', '7.5', '8', '8.5', '9', '9.5', '10', '10.5', '11'];

export const ProductFormScreen: React.FC<Props> = ({ navigation, route }) => {
  const editId = route.params?.productId;
  const isEditing = Boolean(editId);
  const { horizontalPadding, contentWidth } = useResponsive();
  const { showToast } = useToast();

  const [loadingInit, setLoadingInit] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isPopular, setIsPopular] = useState<boolean>(false);
  const [isNew, setIsNew] = useState<boolean>(true);
  const [colorVariants, setColorVariants] = useState<ColorUploadInput[]>([
    { name: 'Mint Mist', hex: '#34C38F' },
  ]);

  const { control, handleSubmit, setValue, watch, reset } = useForm<ProductFormValues>({
    resolver: yupResolver(productSchema),
    defaultValues: {
      name: '',
      subtitle: '',
      brand: 'ShoeZone',
      category_id: 1,
      gender: 'unisex',
      type: 'running',
      description: '',
      price: '',
      stock: '10',
      sizes: '7,7.5,8,8.5,9,9.5,10',
    },
  });

  const selectedCategoryId = watch('category_id');
  const selectedGender = watch('gender');
  const selectedType = watch('type');
  const sizesString = watch('sizes');

  const selectedSizesSet = new Set(
    sizesString
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  );

  const togglePresetSize = (size: string) => {
    const next = new Set(selectedSizesSet);
    if (next.has(size)) {
      next.delete(size);
    } else {
      next.add(size);
    }
    const ordered = PRESET_SIZES.filter((s) => next.has(s));
    const extras = Array.from(next).filter((s) => !PRESET_SIZES.includes(s));
    setValue('sizes', [...ordered, ...extras].join(','), { shouldValidate: true });
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const catRes = await categoryService.list();
        if (active && catRes.success && catRes.data) {
          setCategories(catRes.data);
          if (!isEditing && catRes.data.length > 0) {
            setValue('category_id', catRes.data[0].id);
          }
        }

        if (editId) {
          const prodRes = await productService.detail(editId);
          if (active && prodRes.success && prodRes.data) {
            const p = prodRes.data;
            reset({
              name: p.name,
              subtitle: p.subtitle,
              brand: p.brand,
              category_id: p.category_id,
              gender: p.gender,
              type: p.type,
              description: p.description,
              price: String(p.price),
              stock: String(p.stock),
              sizes: p.sizes.join(','),
            });
            setIsPopular(p.is_popular);
            setIsNew(p.is_new);
            if (p.colors.length > 0) {
              setColorVariants(
                p.colors.map((c) => ({
                  id: c.id,
                  name: c.color_name,
                  hex: c.color_hex,
                  existing_image: c.image,
                  imageUri: c.image_url ?? undefined,
                }))
              );
            }
          }
        }
      } catch (err: unknown) {
        showToast(extractErrorMessage(err), 'error');
      } finally {
        if (active) setLoadingInit(false);
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, [editId, isEditing, reset, setValue, showToast]);

  const pickColorImage = async (idx: number) => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showToast('Gallery permission is required to pick shoe images.', 'error');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.85,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    const ext = asset.uri.split('.').pop()?.toLowerCase() ?? 'png';
    const mime =
      asset.mimeType ?? (ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : 'image/png');

    setColorVariants((prev) =>
      prev.map((c, i) =>
        i === idx
          ? {
              ...c,
              imageUri: asset.uri,
              fileName: asset.fileName ?? `shoe_${Date.now()}_${idx}.${ext}`,
              mimeType: mime,
            }
          : c
      )
    );
  };

  const addColorVariant = () => {
    setColorVariants((prev) => [...prev, { name: '', hex: '#0F4D3A' }]);
  };

  const removeColorVariant = (idx: number) => {
    if (colorVariants.length <= 1) {
      showToast('At least one color variant is required.', 'info');
      return;
    }
    setColorVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const onSubmit = async (values: ProductFormValues) => {
    for (let i = 0; i < colorVariants.length; i += 1) {
      const c = colorVariants[i];
      if (!c.name.trim()) {
        showToast(`Enter a name for Color #${i + 1}`, 'error');
        return;
      }
      if (!c.imageUri && !c.existing_image) {
        showToast(`Pick an image for Color "${c.name}"`, 'error');
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload = {
        id: editId,
        name: values.name.trim(),
        subtitle: values.subtitle.trim(),
        brand: values.brand.trim(),
        category_id: values.category_id,
        gender: values.gender,
        type: values.type,
        description: values.description.trim(),
        price: Number(values.price),
        stock: Number(values.stock),
        sizes: values.sizes
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .join(','),
        is_popular: isPopular,
        is_new: isNew,
        colors: colorVariants,
      };

      if (isEditing) {
        await productService.update(payload);
        showToast('Product updated successfully!', 'success');
      } else {
        await productService.create(payload);
        showToast('Product created successfully!', 'success');
      }
      navigation.goBack();
    } catch (err: unknown) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe}>
        <View style={[styles.container, { maxWidth: Math.min(contentWidth, 600) }]}>
          <View style={[styles.header, { paddingHorizontal: horizontalPadding }]}>
            <IconButton icon="chevron-back" onPress={() => navigation.goBack()} />
            <Text style={styles.title}>{isEditing ? 'Edit Product' : 'Add Product'}</Text>
            <View style={{ width: 44 }} />
          </View>

          {loadingInit ? (
            <LoadingView message="Loading product form..." />
          ) : (
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              style={{ flex: 1 }}
            >
              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{
                  paddingHorizontal: horizontalPadding,
                  paddingBottom: 36,
                }}
              >
                <View style={[styles.card, shadow.card]}>
                  <FormInput
                    control={control}
                    name="name"
                    label="Shoe Name"
                    placeholder="Ultra Run Pro"
                  />
                  <FormInput
                    control={control}
                    name="subtitle"
                    label="Subtitle"
                    placeholder="Men's Running Shoes"
                  />
                  <FormInput
                    control={control}
                    name="brand"
                    label="Brand"
                    placeholder="ShoeZone"
                  />

                  <Text style={styles.fieldLabel}>Category</Text>
                  <View style={styles.chipWrap}>
                    {categories.map((cat) => (
                      <Chip
                        key={cat.id}
                        label={cat.name}
                        selected={selectedCategoryId === cat.id}
                        onPress={() => setValue('category_id', cat.id)}
                      />
                    ))}
                  </View>

                  <Text style={styles.fieldLabel}>Gender</Text>
                  <View style={styles.chipWrap}>
                    {GENDERS.map((g) => (
                      <Chip
                        key={g}
                        label={g.charAt(0).toUpperCase() + g.slice(1)}
                        selected={selectedGender === g}
                        onPress={() => setValue('gender', g)}
                      />
                    ))}
                  </View>

                  <Text style={styles.fieldLabel}>Shoe Type</Text>
                  <View style={styles.chipWrap}>
                    {SHOE_TYPES.map((t) => (
                      <Chip
                        key={t}
                        label={t.charAt(0).toUpperCase() + t.slice(1)}
                        selected={selectedType === t}
                        onPress={() => setValue('type', t)}
                      />
                    ))}
                  </View>

                  <View style={styles.twoColRow}>
                    <View style={{ flex: 1 }}>
                      <FormInput
                        control={control}
                        name="price"
                        label="Price (ETB)"
                        placeholder="3500"
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <FormInput
                        control={control}
                        name="stock"
                        label="Stock"
                        placeholder="20"
                        keyboardType="numeric"
                      />
                    </View>
                  </View>

                  <Text style={styles.fieldLabel}>Quick-Tap Sizes</Text>
                  <View style={styles.chipWrap}>
                    {PRESET_SIZES.map((sz) => (
                      <Chip
                        key={sz}
                        label={sz}
                        selected={selectedSizesSet.has(sz)}
                        onPress={() => togglePresetSize(sz)}
                      />
                    ))}
                  </View>

                  <FormInput
                    control={control}
                    name="sizes"
                    label="Available Sizes (comma-separated)"
                    placeholder="7,7.5,8,8.5,9,9.5,10"
                  />

                  <FormInput
                    control={control}
                    name="description"
                    label="Description"
                    placeholder="Describe cushioning, fit, and materials..."
                    multiline
                  />

                  <View style={styles.switchRow}>
                    <Text style={styles.switchLabel}>Mark as Popular</Text>
                    <Switch
                      value={isPopular}
                      onValueChange={setIsPopular}
                      trackColor={{ false: colors.border, true: colors.accent }}
                      thumbColor={colors.white}
                    />
                  </View>

                  <View style={styles.switchRow}>
                    <Text style={styles.switchLabel}>Mark as New Arrival</Text>
                    <Switch
                      value={isNew}
                      onValueChange={setIsNew}
                      trackColor={{ false: colors.border, true: colors.accent }}
                      thumbColor={colors.white}
                    />
                  </View>
                </View>

                {/* Color Variants + Images */}
                <View style={[styles.card, shadow.card]}>
                  <View style={styles.colorsHeader}>
                    <Text style={styles.sectionTitle}>Color Variants & Images</Text>
                    <Pressable onPress={addColorVariant} style={styles.addColorBtn}>
                      <Ionicons name="add-circle" size={18} color={colors.primary} />
                      <Text style={styles.addColorText}>Add Color</Text>
                    </Pressable>
                  </View>

                  {colorVariants.map((variant, idx) => (
                    <View key={idx} style={styles.colorBox}>
                      <View style={styles.colorTopRow}>
                        <Text style={styles.colorIndex}>Color #{idx + 1}</Text>
                        {colorVariants.length > 1 && (
                          <Pressable onPress={() => removeColorVariant(idx)}>
                            <Ionicons name="trash-outline" size={18} color={colors.danger} />
                          </Pressable>
                        )}
                      </View>

                      <Input
                        label="Color Name"
                        placeholder="e.g. Mint Mist"
                        value={variant.name}
                        onChangeText={(txt) =>
                          setColorVariants((prev) =>
                            prev.map((c, i) => (i === idx ? { ...c, name: txt } : c))
                          )
                        }
                      />

                      <Text style={styles.fieldLabel}>Color Swatch</Text>
                      <View style={styles.swatchRow}>
                        {HEX_SWATCHES.map((hex) => (
                          <Pressable
                            key={hex}
                            onPress={() =>
                              setColorVariants((prev) =>
                                prev.map((c, i) => (i === idx ? { ...c, hex } : c))
                              )
                            }
                            style={[
                              styles.swatchCircle,
                              { backgroundColor: hex },
                              variant.hex === hex && styles.swatchSelected,
                            ]}
                          />
                        ))}
                      </View>

                      <Pressable
                        onPress={() => void pickColorImage(idx)}
                        style={styles.imagePickerBtn}
                      >
                        {variant.imageUri ? (
                          <Image
                            source={{ uri: variant.imageUri }}
                            contentFit="contain"
                            style={styles.previewImg}
                          />
                        ) : (
                          <View style={styles.pickPlaceholder}>
                            <Ionicons
                              name="image-outline"
                              size={26}
                              color={colors.primary}
                            />
                            <Text style={styles.pickText}>
                              Tap to pick shoe image (PNG/JPG/WEBP, max 2 MB)
                            </Text>
                          </View>
                        )}
                      </Pressable>
                    </View>
                  ))}
                </View>

                <Button
                  title={isEditing ? 'Update Product' : 'Create Product'}
                  icon="checkmark-circle-outline"
                  loading={submitting}
                  onPress={handleSubmit(onSubmit)}
                  fullWidth
                />
              </ScrollView>
            </KeyboardAvoidingView>
          )}
        </View>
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
    padding: 18,
    marginBottom: 14,
  },
  fieldLabel: {
    fontFamily: fontFamily.semibold,
    fontSize: 13,
    color: colors.text,
    marginBottom: 8,
    marginLeft: 2,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 12,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceMuted,
  },
  switchLabel: {
    fontFamily: fontFamily.medium,
    fontSize: 14.5,
    color: colors.text,
  },
  colorsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 16,
    color: colors.text,
  },
  addColorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surfaceMintCard,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  addColorText: {
    fontFamily: fontFamily.semibold,
    fontSize: 12.5,
    color: colors.primary,
  },
  colorBox: {
    backgroundColor: colors.surfaceSoft,
    borderRadius: radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  colorTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  colorIndex: {
    fontFamily: fontFamily.bold,
    fontSize: 13.5,
    color: colors.primary,
  },
  swatchRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  swatchCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  swatchSelected: {
    borderWidth: 3,
    borderColor: colors.text,
    transform: [{ scale: 1.12 }],
  },
  imagePickerBtn: {
    height: 126,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  previewImg: {
    width: '90%',
    height: '90%',
  },
  pickPlaceholder: {
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 6,
  },
  pickText: {
    fontFamily: fontFamily.medium,
    fontSize: 12.5,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
