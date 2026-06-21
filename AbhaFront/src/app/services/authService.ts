import api from './api';

// ===== Types / Interfaces =====

export interface RegisterPayload {
  fullName: string;
  phoneNumber: string;
  password: string;
  email: string;
  accountType: 'Tourist' | 'TourGuide';
}

export interface LoginPayload {
  phoneNumber: string;
  password: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}

export interface AuthResponse {
  token: string;
  refreshToken: string;
  fullName: string;
  phoneNumber: string;
  email: string;
  roles?: string[];
  type?: string;
}

// ===== Auth API Functions =====

/**
 * POST /api/Auth/register
 * Registers a new user (tourist or guide)
 */
export const register = async (payload: RegisterPayload): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>('/Auth/register', payload);
  return response.data;
};

/**
 * POST /api/Auth/login
 * Logs in an existing user and returns tokens
 */
export const login = async (payload: LoginPayload): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>('/Auth/login', payload);
  return response.data;
};

/**
 * POST /api/Auth/refresh-token
 * Refreshes the access token using the refresh token
 */
export const refreshToken = async (refreshToken: string): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>('/Auth/refresh-token', { refreshToken });
  return response.data;
};

/**
 * POST /api/Auth/logout
 * Logs out the current user and invalidates the refresh token
 */
export const logout = async (refreshToken: string): Promise<void> => {
  await api.post('/Auth/logout', { refreshToken });
};

/**
 * POST /api/Auth/change-password
 * Changes the authenticated user's password
 */
export const changePassword = async (payload: ChangePasswordPayload): Promise<void> => {
  await api.post('/Auth/change-password', payload);
};

// ===== Helper: Decode JWT payload and extract the user ID claim =====
// ASP.NET Identity emits ClaimTypes.NameIdentifier which maps to the
// long-form key in the JWT payload. We check both the long-form and
// short-form ('sub' / 'nameid') so this works regardless of JWT library.
export const parseUserIdFromToken = (token: string): string => {
  try {
    const payloadBase64 = token.split('.')[1];
    if (!payloadBase64) return '';
    const payload = JSON.parse(atob(payloadBase64.replace(/-/g, '+').replace(/_/g, '/')));
    return (
      payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] ||
      payload['nameid'] ||
      payload['sub'] ||
      ''
    );
  } catch {
    return '';
  }
};

// ===== Helper: Save auth data to localStorage =====
export const saveAuthToStorage = (data: any) => {
  const token = data.token || data.Token || '';
  localStorage.setItem('token', token);
  localStorage.setItem('refreshToken', data.refreshToken || data.RefreshToken || '');
  localStorage.setItem('isLoggedIn', 'true');
  localStorage.setItem('userName', data.fullName || data.FullName || 'User');
  localStorage.setItem('userPhone', data.phoneNumber || data.PhoneNumber || '');
  localStorage.setItem('userEmail', data.email || data.Email || '');

  // Extract and store the user's ASP.NET Identity GUID from the JWT
  const userId = parseUserIdFromToken(token);
  if (userId) localStorage.setItem('userId', userId);

  // ── Role resolution (priority order) ──────────────────────────────────
  // 1. Caller can pass `type` (extracted from JWT in Login.tsx)
  // 2. roles[] array from response body
  // 3. Decode JWT directly for .NET long-form role URI claim
  // 4. Fallback to 'tourist'
  let rawRole: string = '';

  if (data.type) {
    rawRole = data.type;
  } else if (data.roles?.length || data.Roles?.length) {
    rawRole = (data.roles || data.Roles)[0];
  } else if (token) {
    try {
      const payload = JSON.parse(
        atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))
      );
      rawRole =
        payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ||
        payload.role ||
        payload.Role ||
        '';
      if (Array.isArray(rawRole)) rawRole = rawRole[0] || '';
    } catch { rawRole = ''; }
  }

  if (!rawRole) rawRole = 'tourist';

  // Store raw (original case from .NET) — used for backend-facing comparisons
  localStorage.setItem('userRoleRaw', rawRole);
  // Store lowercase — used by RoleGuard / routing
  localStorage.setItem('userRole', rawRole.toLowerCase());
};

// ===== Helper: Clear auth data on logout =====
export const clearAuthFromStorage = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('isLoggedIn');
  localStorage.removeItem('userName');
  localStorage.removeItem('userPhone');
  localStorage.removeItem('userEmail');
  localStorage.removeItem('userRole');
  localStorage.removeItem('userRoleRaw');  // ✕ also clear raw form
  localStorage.removeItem('userId');
};
