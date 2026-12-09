import { apiClient } from '@/api/client';
import { ApiResponse } from '@/types/api';
import { User } from '@/types/models';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponseData {
  token: string;
  user: User;
}

export interface RegisterPayload {
  full_name: string;
  email: string;
  phone: string;
  password: string;
}

export interface ForgotPasswordData {
  email: string;
  demo_code: string;
}

export interface ResetPasswordPayload {
  email: string;
  code: string;
  new_password: string;
}

export interface ChangePasswordPayload {
  current_password: string;
  new_password: string;
}

export interface UpdateProfilePayload {
  full_name: string;
  email: string;
  phone: string;
}

export interface GoogleLoginPayload {
  email: string;
  full_name?: string;
}

export interface PhoneOtpData {
  phone: string;
  demo_code: string;
}

export interface PhoneVerifyPayload {
  phone: string;
  code: string;
  full_name?: string;
}

export const authService = {
  async login(payload: LoginPayload): Promise<ApiResponse<LoginResponseData>> {
    const res = await apiClient.post<ApiResponse<LoginResponseData>>('auth/login.php', payload);
    return res.data;
  },

  async register(payload: RegisterPayload): Promise<ApiResponse<{ user: User }>> {
    const res = await apiClient.post<ApiResponse<{ user: User }>>('auth/register.php', payload);
    return res.data;
  },

  async logout(): Promise<ApiResponse<null>> {
    const res = await apiClient.post<ApiResponse<null>>('auth/logout.php');
    return res.data;
  },

  async me(): Promise<ApiResponse<{ user: User }>> {
    const res = await apiClient.get<ApiResponse<{ user: User }>>('auth/me.php');
    return res.data;
  },

  async updateProfile(payload: UpdateProfilePayload): Promise<ApiResponse<{ user: User }>> {
    const res = await apiClient.post<ApiResponse<{ user: User }>>('auth/update_profile.php', payload);
    return res.data;
  },

  async changePassword(payload: ChangePasswordPayload): Promise<ApiResponse<null>> {
    const res = await apiClient.post<ApiResponse<null>>('auth/change_password.php', payload);
    return res.data;
  },

  async forgotPassword(email: string): Promise<ApiResponse<ForgotPasswordData>> {
    const res = await apiClient.post<ApiResponse<ForgotPasswordData>>('auth/forgot_password.php', {
      email,
    });
    return res.data;
  },

  async resetPassword(payload: ResetPasswordPayload): Promise<ApiResponse<null>> {
    const res = await apiClient.post<ApiResponse<null>>('auth/reset_password.php', payload);
    return res.data;
  },

  async googleLogin(payload: GoogleLoginPayload): Promise<ApiResponse<LoginResponseData>> {
    const res = await apiClient.post<ApiResponse<LoginResponseData>>('auth/google.php', payload);
    return res.data;
  },

  async sendPhoneOtp(phone: string): Promise<ApiResponse<PhoneOtpData>> {
    const res = await apiClient.post<ApiResponse<PhoneOtpData>>('auth/phone_send_otp.php', {
      phone,
    });
    return res.data;
  },

  async verifyPhoneOtp(payload: PhoneVerifyPayload): Promise<ApiResponse<LoginResponseData>> {
    const res = await apiClient.post<ApiResponse<LoginResponseData>>(
      'auth/phone_verify.php',
      payload
    );
    return res.data;
  },
};
