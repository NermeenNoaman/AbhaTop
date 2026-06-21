import api from './api';

// ─── Types ─────────────────────────────────────────────────────────────────
export interface WalletData {
  pendingBalance: number;
  availableBalance: number;
  totalBalance: number;
}

export interface WithdrawPayload {
  amount: number;
  bankName: string;
  iban: string;
}

export interface WithdrawResponse {
  message: string;
}

export interface PendingWithdrawRequest {
  requestId: number;
  guideName: string;
  phoneNumber: string;
  guideEmail: string;
  amount: number;
  bankName: string;
  iban: string;
  requestDate: string;
}

// ─── Guide APIs ────────────────────────────────────────────────────────────

/** GET /api/Wallet/my-wallet — Guide Bearer Token */
export const getMyWallet = async (): Promise<WalletData> => {
  const res = await api.get<WalletData>('/Wallet/my-wallet');
  return res.data;
};

/** POST /api/Wallet/withdraw — Guide Bearer Token */
export const submitWithdrawal = async (payload: WithdrawPayload): Promise<WithdrawResponse> => {
  const res = await api.post<WithdrawResponse>('/Wallet/withdraw', payload);
  return res.data;
};

// ─── Admin APIs ────────────────────────────────────────────────────────────

/** GET /api/Wallet/admin/pending-requests — Admin Bearer Token */
export const getPendingWithdrawRequests = async (): Promise<PendingWithdrawRequest[]> => {
  const res = await api.get<PendingWithdrawRequest[]>('/Wallet/admin/pending-requests');
  return res.data;
};

/** PUT /api/Wallet/admin/approve-request/{id} — Admin Bearer Token */
export const approveWithdrawRequest = async (requestId: number): Promise<{ message: string }> => {
  const res = await api.put<{ message: string }>(`/Wallet/admin/approve-request/${requestId}`);
  return res.data;
};
