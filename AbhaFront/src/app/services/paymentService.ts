import api from './api';

export interface InitiatePaymentPayload {
  type: string;
  referenceId?: number;     // OLD flow (kept for GuideSubscription etc.)
  paymentMethod?: string;
  callbackUrl?: string;
  successUrl?: string;
  cancelUrl?: string;
}

/** New booking-first flow — all booking details sent directly to Payment/initiate */
export interface BookingInitiatePayload {
  type: 'Booking';
  bookingEntityType: 'Destination' | 'HeritageStay' | 'AbroadDestination';
  entityId: number;
  startDate: string;             // "YYYY-MM-DD"
  endDate?: string | null;       // "YYYY-MM-DD" — required for HeritageStay & Abroad
  noOfAdults: number;
  noOfChildren: number;
  noOfElderly: number;
  notes?: string;
  paymentMethod: 'Online';
}


export interface InitiatePaymentResponse {
  id?: string;             // "inv_..." — معرّف الفاتورة في Moyasar
  invoice_url?: string;   // رابط بوابة الدفع — نحوّل له اليوزر
  url?: string;           // احتياطي
  transaction_url?: string;
  status?: string;
  amount?: number;
  type?: string;
  [key: string]: any;
}

export interface VerifyPaymentResponse {
  status: string;
  type?: string;           // 'ProductOrder' | 'Booking' | 'GuideSubscription'
  message?: string;
  [key: string]: any;
}


export const paymentApi = {
  /**
   * POST /api/Payment/initiate
   * Initiates a payment session and returns a redirect URL.
   */
  initiate: async (payload: InitiatePaymentPayload): Promise<InitiatePaymentResponse> => {
    const response = await api.post<InitiatePaymentResponse>('/Payment/initiate', payload);
    return response.data;
  },

  /**
   * POST /api/Payment/initiate  (new booking-first flow)
   * Sends full booking details directly — backend creates booking ONLY after payment succeeds.
   */
  initiateBooking: async (payload: BookingInitiatePayload): Promise<InitiatePaymentResponse> => {
    const response = await api.post<InitiatePaymentResponse>('/Payment/initiate', payload);
    return response.data;
  },


  /**
   * GET /api/Payment/verify/{id}
   * Verifies a payment by its Moyasar transaction ID.
   */
  verify: async (id: string): Promise<VerifyPaymentResponse> => {
    const response = await api.get<VerifyPaymentResponse>(`/Payment/verify/${id}`);
    return response.data;
  },

  /**
   * POST /api/Payment/activate-free-guide
   * Activates a free guide subscription directly.
   */
  activateFreeGuide: async (): Promise<any> => {
    const response = await api.post('/Payment/activate-free-guide');
    return response.data;
  },
};
