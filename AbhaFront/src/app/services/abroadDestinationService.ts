import axios from 'axios';
import api, { publicApi } from './api';

export interface AbroadBookingPayload {
  abroadDestinationId: number;
  startDate: string;
  endDate?: string | null;
  noOfAdults: number;
  noOfChildren: number;
  noOfElderly: number;
  paymentMethod: 'Online';
  notes?: string;
}

export interface BookingResponse {
  bookingNumber: number;
  bookingId?: number;
  status?: string;
}

export interface AbroadDestinationMedia {
  id: number;
  title?: string;
  photoUrl: string;
  mediaType?: string;
}

export interface AbroadDestination {
  id: number;
  titleEn: string;
  titleAr: string;
  descriptionEn: string;
  descriptionAr: string;
  locationEn: string;
  locationAr: string;
  price: number;
  durationInDays?: number;
  mainPhoto: string;
  isActive: boolean;
  activitiesAr: string[];
  activitiesEn: string[];
  gallery: AbroadDestinationMedia[];
}

export const abroadDestinationService = {
  getAll: async (): Promise<AbroadDestination[]> => {
    const response = await publicApi.get<AbroadDestination[]>('AbroadDestinations');
    return response.data;
  },

  getById: async (id: number | string): Promise<AbroadDestination> => {
    const response = await publicApi.get<AbroadDestination>(`AbroadDestinations/${id}`);
    return response.data;
  },

  create: async (formData: FormData): Promise<AbroadDestination> => {
    const response = await api.post<AbroadDestination>('AbroadDestinations', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  update: async (id: number | string, formData: FormData): Promise<void> => {
    await api.put(`AbroadDestinations/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  delete: async (id: number | string): Promise<void> => {
    await api.delete(`AbroadDestinations/${id}`);
  },

  addMedia: async (id: number | string, formData: FormData): Promise<AbroadDestinationMedia> => {
    const response = await api.post<AbroadDestinationMedia>(`AbroadDestinations/${id}/media`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  deleteMedia: async (destinationId: number | string, mediaId: number | string): Promise<void> => {
    await api.delete(`AbroadDestinations/${destinationId}/media/${mediaId}`);
  },

  createBooking: async (payload: AbroadBookingPayload): Promise<BookingResponse> => {
    const token = localStorage.getItem('token');
    // استخدام URL مباشر وصافٍ بدون تكرار /api
    const response = await axios.post<BookingResponse>(
      'https://abhatoptou.com/api/api/Bookings/abroadDestination',
      payload,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );
    return response.data;
  },

  getDeletedDestinations: async (): Promise<AbroadDestination[]> => {
    const response = await api.get<AbroadDestination[]>('AbroadDestinations/all/deleted');
    return Array.isArray(response.data) ? response.data : [];
  },

  restoreDestination: async (id: number | string): Promise<void> => {
    await api.patch(`AbroadDestinations/${id}/restore`);
  },
};
