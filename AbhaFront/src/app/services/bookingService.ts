import api from './api';
import axios from 'axios';

// ─── Types matching the real API response ─────────────────────────────────────

export interface BookingDetail {
  entityId: number;
  entityType: 'Destination' | 'HeritageStay' | string;
  priceAtBooking: number;
  noOfAdults: number;
  noOfChildren: number;
  noOfElderly: number;
  entityName?: string;
  entityAddress?: string;
}

export interface AdminBooking {
  bookingType?: string;
  bookingNumber: number;          // primary unique key (no separate "id" field)
  userId: number;
  userName: string;
  userPhoneNumber: string;
  guideName: string;
  guideUserId: number;            // 0 = platform-managed (no specific guide)
  totalAmount: number;
  bookingDate: string;
  startDate: string;
  endDate: string;
  paymentMethod: string;
  notes: string | null;
  status: string;                 // "Pending" | "Completed" | "Cancelled" | "Confirmed" | "Upcoming"
  dateCancelled: string | null;
  bookingDetails: BookingDetail[];
  propertyName?: string;
  propertyLocation?: string;
  destinationTitle?: string;      // Arabic package/offer name (Destination bookings only)
  abroadDestinationTitle?: string; // Abroad destination title (AbroadDestination bookings only)
  // Guide-endpoint extra fields (guide-bookings response)
  tourDate?: string;              // single tour date (may alias startDate)
  touristName?: string;           // alias for userName in guide endpoint
  touristPhone?: string;          // alias for userPhoneNumber in guide endpoint
  totalPeople?: number;           // total participant count
}

interface PagedResponse {
  data: AdminBooking[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
}

// ─── Service functions ────────────────────────────────────────────────────────

/** GET /api/Bookings — admin/employee, token auto-attached.
 *  pageSize=9999 tells the backend to bypass pagination and return the full list. */
export async function getAllBookings(status?: string): Promise<AdminBooking[]> {
  const token = localStorage.getItem('token');
  const params: any = { pageSize: 9999, pageNumber: 1 };
  if (status) params.status = status;

  const res = await axios.get<PagedResponse | AdminBooking[]>('https://abhatoptou.com/api/api/Bookings', {
    params,
    headers: { Authorization: `Bearer ${token}` }
  });
  const raw = res.data;
  // Backend upgraded: returns plain array OR paged envelope — handle both
  if (Array.isArray(raw)) return raw;
  return (raw as PagedResponse).data ?? [];
}

/** PATCH /api/Bookings/{bookingNumber}/complete */
export async function completeBooking(bookingNumber: number): Promise<void> {
  const token = localStorage.getItem('token');
  await axios.patch(`https://abhatoptou.com/api/api/Bookings/${bookingNumber}/complete`, {}, {
    headers: { Authorization: `Bearer ${token}` }
  });
}

/**
 * GET /api/Bookings/find-room-id?touristId=...&guideUserId=...
 * Returns { roomId: number }  — roomId === 0 means no chat exists yet
 */
export async function findChatRoomId(
  touristId: number,
  guideUserId: number
): Promise<number> {
  const res = await api.get<{ roomId: number }>('/Bookings/find-room-id', {
    params: { touristId, guideUserId },
  });
  return res.data.roomId ?? 0;
}

/**
 * GET /api/Bookings
 * The backend automatically filters by the authenticated user's role
 * (TourGuide / ApprovedGuide) and returns a paged envelope:
 *   { data: [...], totalCount, pageNumber, pageSize }
 * The bearer token is attached automatically by the axios interceptor.
 */
export async function getGuideBookings(): Promise<AdminBooking[]> {
  const res = await api.get<any>('/Bookings');
  const raw = res.data;

  // Unwrap paged envelope — backend returns { data: [...] } for authenticated guides.
  // Also handle plain arrays and other envelope shapes for forward-compatibility.
  const arr: any[] = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.data)
    ? raw.data          // ✅ primary path: { data: [...], totalCount, ... }
    : Array.isArray(raw?.items)
    ? raw.items
    : Array.isArray(raw?.bookings)
    ? raw.bookings
    : [];

  // Normalise each item so GuideBookings.tsx works with consistent field names.
  // Handles camelCase and PascalCase response shapes.
  return arr.map((item: any): AdminBooking => ({
    bookingType:      item.bookingType     ?? item.BookingType     ?? undefined,
    bookingNumber:    item.bookingNumber   ?? item.BookingNumber   ?? item.id        ?? 0,
    userId:           item.userId          ?? item.UserId          ?? item.touristId ?? item.TouristId ?? 0,
    userName:         item.touristName     ?? item.TouristName     ?? item.userName  ?? item.UserName  ?? '—',
    userPhoneNumber:  item.touristPhone    ?? item.TouristPhone    ?? item.userPhoneNumber ?? item.UserPhoneNumber ?? '',
    guideName:        item.guideName       ?? item.GuideName       ?? '',
    guideUserId:      item.guideUserId     ?? item.GuideUserId     ?? 0,
    totalAmount:      item.totalAmount     ?? item.TotalAmount     ?? item.totalPrice ?? item.TotalPrice ?? 0,
    bookingDate:      item.bookingDate     ?? item.BookingDate     ?? item.createdAt ?? '',
    // Accept tourDate OR startDate as the main date; prefer tourDate
    startDate:        item.tourDate        ?? item.TourDate        ?? item.startDate ?? item.StartDate ?? '',
    endDate:          item.endDate         ?? item.EndDate         ?? item.tourDate  ?? item.TourDate  ?? '',
    paymentMethod:    item.paymentMethod   ?? item.PaymentMethod   ?? '',
    notes:            item.notes           ?? item.Notes           ?? null,
    status:           item.status          ?? item.Status          ?? 'Pending',
    dateCancelled:    item.dateCancelled   ?? item.DateCancelled   ?? null,
    bookingDetails:   Array.isArray(item.bookingDetails ?? item.BookingDetails)
                        ? (item.bookingDetails ?? item.BookingDetails)
                        : [],
    destinationTitle: item.destinationTitle ?? item.DestinationTitle
                      ?? item.tourTitle    ?? item.TourTitle
                      ?? item.title        ?? item.Title ?? undefined,
    propertyName:     item.propertyName    ?? item.PropertyName    ?? undefined,
    // Extra guide-specific display fields
    tourDate:         item.tourDate        ?? item.TourDate        ?? item.startDate ?? undefined,
    touristName:      item.touristName     ?? item.TouristName     ?? item.userName  ?? undefined,
    touristPhone:     item.touristPhone    ?? item.TouristPhone    ?? item.userPhoneNumber ?? undefined,
    totalPeople:      item.totalPeople     ?? item.TotalPeople
                      ?? item.numberOfPeople ?? item.NumberOfPeople ?? undefined,
  }));
}

/** PUT /api/Bookings/{bookingNumber}/update-dates */
export async function updateBookingDates(
  bookingNumber: number,
  startDate: string,
  endDate: string
): Promise<void> {
  await api.put(`/Bookings/${bookingNumber}/update-dates`, { startDate, endDate });
}
