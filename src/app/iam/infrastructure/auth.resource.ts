import { BusinessType } from '../../shared/config/menu';

export interface SessionResource {
  token: string;
  email: string;
  businessName: string;
  businessType: BusinessType;
}

export interface RegisterRequest {
  businessName: string;
  email: string;
  password: string;
  businessType: BusinessType;
}

export interface MessageResource {
  message: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}
