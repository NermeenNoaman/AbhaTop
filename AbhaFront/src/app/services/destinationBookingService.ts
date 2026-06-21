import api from './api';

// ─── Types ──────────────────────────────────────────────────────────────────

export interface DestinationBookingPayload {
  destinationId: number;
  startDate: string;           // "YYYY-MM-DD"
  endDate?: string | null;     // optional — backend may auto-calculate
  noOfAdults: number;
  noOfChildren: number;
  noOfElderly: number;
  paymentMethod: 'Online';
  notes?: string;
}

export interface DestinationBookingResponse {
  bookingNumber: number;
  bookingId?: number;
  status?: string;
  message?: string;
  [key: string]: any;
}

// ─── API ────────────────────────────────────────────────────────────────────

/**
 * POST /api/Bookings/destination
 * Creates a destination booking and returns bookingNumber for payment initiation.
 */
export const createDestinationBooking = async (
  payload: DestinationBookingPayload
): Promise<DestinationBookingResponse> => {
  const response = await api.post<DestinationBookingResponse>(
    '/Bookings/destination',
    payload
  );
  return response.data;
};
