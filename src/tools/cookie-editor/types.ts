export interface CookieItem {
  name: string;
  value: string;
  domain: string;
  path: string;
  secure: boolean;
  httpOnly: boolean;
  sameSite: 'no_restriction' | 'lax' | 'strict' | 'unspecified';
  session: boolean;
  expirationDate?: number;
  storeId?: string;
  hostOnly?: boolean;
}

export type SameSiteOption = 'Lax' | 'Strict' | 'None' | 'Unspecified';
export type ExpiresOption = 'Session' | 'On date';

export interface CookieFormData {
  name: string;
  domain: string;
  value: string;
  path: string;
  sameSite: SameSiteOption;
  expiresType: ExpiresOption;
  expirationDateStr?: string;
  secure: boolean;
  httpOnly: boolean;
}
