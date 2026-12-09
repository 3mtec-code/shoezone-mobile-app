import * as yup from 'yup';

const passwordRule = yup
  .string()
  .required('Password is required')
  .min(8, 'Password must be at least 8 characters')
  .matches(/[A-Za-z]/, 'Password must contain at least one letter')
  .matches(/[0-9]/, 'Password must contain at least one number');

const phoneRule = yup
  .string()
  .required('Phone number is required')
  .matches(/^\+?[0-9]{9,13}$/, 'Phone must be 9 to 13 digits');

export interface LoginFormValues {
  email: string;
  password: string;
}

export const loginSchema: yup.ObjectSchema<LoginFormValues> = yup.object({
  email: yup.string().trim().required('Email is required').email('Enter a valid email address'),
  password: yup.string().required('Password is required'),
});

export interface RegisterFormValues {
  full_name: string;
  email: string;
  phone: string;
  password: string;
  confirm_password: string;
}

export const registerSchema: yup.ObjectSchema<RegisterFormValues> = yup.object({
  full_name: yup
    .string()
    .trim()
    .required('Full name is required')
    .min(2, 'Full name must be at least 2 characters'),
  email: yup.string().trim().required('Email is required').email('Enter a valid email address'),
  phone: phoneRule,
  password: passwordRule,
  confirm_password: yup
    .string()
    .required('Please confirm your password')
    .oneOf([yup.ref('password')], 'Passwords do not match'),
});

export interface ForgotPasswordFormValues {
  email: string;
}

export const forgotSchema: yup.ObjectSchema<ForgotPasswordFormValues> = yup.object({
  email: yup.string().trim().required('Email is required').email('Enter a valid email address'),
});

export interface ResetPasswordFormValues {
  email: string;
  code: string;
  new_password: string;
  confirm_password: string;
}

export const resetSchema: yup.ObjectSchema<ResetPasswordFormValues> = yup.object({
  email: yup.string().trim().required('Email is required').email('Enter a valid email address'),
  code: yup
    .string()
    .trim()
    .required('Reset code is required')
    .matches(/^[0-9]{6}$/, 'Reset code must be 6 digits'),
  new_password: passwordRule,
  confirm_password: yup
    .string()
    .required('Please confirm your new password')
    .oneOf([yup.ref('new_password')], 'Passwords do not match'),
});

export interface ChangePasswordFormValues {
  current_password: string;
  new_password: string;
  confirm_password: string;
}

export const changePasswordSchema: yup.ObjectSchema<ChangePasswordFormValues> = yup.object({
  current_password: yup.string().required('Current password is required'),
  new_password: passwordRule,
  confirm_password: yup
    .string()
    .required('Please confirm your new password')
    .oneOf([yup.ref('new_password')], 'Passwords do not match'),
});

export interface ProfileFormValues {
  full_name: string;
  email: string;
  phone: string;
}

export const profileSchema: yup.ObjectSchema<ProfileFormValues> = yup.object({
  full_name: yup
    .string()
    .trim()
    .required('Full name is required')
    .min(2, 'Full name must be at least 2 characters'),
  email: yup.string().trim().required('Email is required').email('Enter a valid email address'),
  phone: phoneRule,
});

export interface CheckoutFormValues {
  shipping_address: string;
  phone: string;
}

export const checkoutSchema: yup.ObjectSchema<CheckoutFormValues> = yup.object({
  shipping_address: yup
    .string()
    .trim()
    .required('Delivery address is required')
    .min(5, 'Please enter a full delivery address'),
  phone: phoneRule,
});

export interface ProductFormValues {
  name: string;
  subtitle: string;
  brand: string;
  category_id: number;
  gender: 'men' | 'women' | 'unisex';
  type: string;
  description: string;
  price: string;
  stock: string;
  sizes: string;
}

export const productSchema: yup.ObjectSchema<ProductFormValues> = yup.object({
  name: yup.string().trim().required('Product name is required').min(2, 'At least 2 characters'),
  subtitle: yup
    .string()
    .trim()
    .required('Subtitle is required')
    .min(2, 'e.g. Men\'s Running Shoes'),
  brand: yup.string().trim().required('Brand is required'),
  category_id: yup.number().required('Category is required').min(1, 'Select a category'),
  gender: yup
    .mixed<'men' | 'women' | 'unisex'>()
    .oneOf(['men', 'women', 'unisex'])
    .required('Gender is required'),
  type: yup.string().trim().required('Shoe type is required'),
  description: yup
    .string()
    .trim()
    .required('Description is required')
    .min(10, 'Description must be at least 10 characters'),
  price: yup
    .string()
    .required('Price is required')
    .test('positive', 'Price must be greater than 0', (val) => Number(val) > 0),
  stock: yup
    .string()
    .required('Stock is required')
    .test('non-negative', 'Stock must be 0 or greater', (val) => {
      const n = Number(val);
      return Number.isInteger(n) && n >= 0;
    }),
  sizes: yup.string().trim().required('Enter comma-separated sizes (e.g. 7,8,8.5,9)'),
});

export interface CategoryFormValues {
  name: string;
}

export const categorySchema: yup.ObjectSchema<CategoryFormValues> = yup.object({
  name: yup
    .string()
    .trim()
    .required('Category name is required')
    .min(2, 'Category name must be at least 2 characters'),
});

export interface ReviewFormValues {
  rating: number;
  comment: string;
}

export const reviewSchema: yup.ObjectSchema<ReviewFormValues> = yup.object({
  rating: yup.number().required('Select a rating').min(1, 'Select 1 to 5 stars').max(5),
  comment: yup
    .string()
    .trim()
    .required('Review comment is required')
    .min(3, 'Comment must be at least 3 characters'),
});

export interface GoogleAuthFormValues {
  full_name: string;
  email: string;
}

export const googleAuthSchema: yup.ObjectSchema<GoogleAuthFormValues> = yup.object({
  full_name: yup.string().trim().required('Full name is required').min(2, 'At least 2 characters'),
  email: yup.string().trim().required('Google email is required').email('Enter a valid email address'),
});

export interface PhoneSendFormValues {
  phone: string;
}

export const phoneSendSchema: yup.ObjectSchema<PhoneSendFormValues> = yup.object({
  phone: phoneRule,
});

export interface PhoneVerifyFormValues {
  code: string;
  full_name: string;
}

export const phoneVerifySchema: yup.ObjectSchema<PhoneVerifyFormValues> = yup.object({
  code: yup
    .string()
    .trim()
    .required('Verification code is required')
    .matches(/^[0-9]{6}$/, 'Enter the 6-digit code'),
  full_name: yup.string().trim().default(''),
});
