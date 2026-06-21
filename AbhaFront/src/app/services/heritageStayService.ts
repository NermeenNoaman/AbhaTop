import api, { publicApi } from './api';
import { PagedResult } from './festivalService';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface HeritageStayDto {
  titleAr: string;
  titleEn: string;
  locationAr: string;
  locationEn: string;
  descriptionAr: string;
  descriptionEn: string;
  pricePerNight: number;
  isAvailable: boolean;   // ✅ was missing — caused .toString() crash
  maxGuests: number;
}

export interface HeritageStayResponseDto extends HeritageStayDto {
  id: number;
  mainImage?: string;
  photoUrls: string[];

  // ── PascalCase aliases — emitted by .NET when JSON serialization
  //    is not configured to use camelCase (i.e. no AddJsonOptions camelCase policy)
  MaxGuests?: number;
  PricePerNight?: number;
  IsAvailable?: boolean;
  MainImage?: string;
  MediaGallery?: Array<{ id: number; photoUrl?: string; PhotoUrl?: string; title?: string; description?: string; mediaType?: 0 | 1 }>;
  mediaGallery?:  Array<{ id: number; photoUrl?: string; PhotoUrl?: string; title?: string; description?: string; mediaType?: 0 | 1 }>;
}

export interface CreateHeritageStayDto extends HeritageStayDto { }
export interface UpdateHeritageStayDto extends HeritageStayDto { }

export interface HeritageStayQueryParameters {
  searchTerm?: string;
  location?: string;
  isAvailable?: boolean;
  minGuests?: number;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: string;
  lang?: string;
  isDescending?: boolean;
  pageNumber?: number;
  pageSize?: number;
}

// ─── Service functions ────────────────────────────────────────────────────────

/** GET /api/HeritageStays  — public, no auth needed */
export const getAllHeritageStays = async (
  params: HeritageStayQueryParameters = {}
): Promise<PagedResult<HeritageStayResponseDto>> => {
  const response = await publicApi.get('/HeritageStays', { params });
  return response.data;
};

/** GET /api/HeritageStays/{id}  — public, no auth needed */
export const getHeritageStayById = async (id: number): Promise<HeritageStayResponseDto> => {
  const response = await publicApi.get(`/HeritageStays/${id}`);
  return response.data;
};

function buildHeritageStayFormData(
  data: CreateHeritageStayDto | UpdateHeritageStayDto,
  file?: File | null,
  id?: number
): FormData {
  const fd = new FormData();

  // ✅ Backend: [FromForm] IFormFile PhotoFile  (NOT 'File')
  if (file) fd.append('PhotoFile', file);
  if (id !== undefined && id !== null) fd.append('Id', String(id));

  // ── String fields — case-sensitive, match C# DTO property names ──
  if (data.titleAr)       fd.append('TitleAr',       data.titleAr);
  if (data.titleEn)       fd.append('TitleEn',       data.titleEn);
  if (data.locationAr)    fd.append('LocationAr',    data.locationAr);
  if (data.locationEn)    fd.append('LocationEn',    data.locationEn);
  if (data.descriptionAr) fd.append('DescriptionAr', data.descriptionAr);
  if (data.descriptionEn) fd.append('DescriptionEn', data.descriptionEn);

  // ── Numeric fields — guarded against undefined/null before String() call ──
  if (data.pricePerNight !== undefined && data.pricePerNight !== null) {
    fd.append('PricePerNight', String(data.pricePerNight));
  }
  if (data.maxGuests !== undefined && data.maxGuests !== null) {
    fd.append('MaxGuests', String(data.maxGuests));
  }

  // ── Boolean ──
  const isAvailable = (data as any).isAvailable ?? true;
  fd.append('IsAvailable', String(isAvailable));

  return fd;
}

/** POST /api/HeritageStays  — Admin or Employee */
export const createHeritageStay = async (
  dto: CreateHeritageStayDto,
  file?: File | null
): Promise<HeritageStayResponseDto> => {
  const fd = buildHeritageStayFormData(dto, file);
  const response = await api.post('/HeritageStays', fd, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return response.data;
};

/** PUT /api/HeritageStays/{id}  — Admin or Employee */
export const updateHeritageStay = async (
  id: number,
  dto: UpdateHeritageStayDto,
  file?: File | null
): Promise<HeritageStayResponseDto> => {
  const fd = buildHeritageStayFormData(dto, file, id);
  const response = await api.put(`/HeritageStays/${id}`, fd, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return response.data;
};

/** GET /api/HeritageStays/deleted — Admin or Employee */
export const getDeletedHeritageStays = async (): Promise<HeritageStayResponseDto[]> => {
  const response = await api.get('/HeritageStays/deleted');
  return response.data;
};

/** PATCH /api/HeritageStays/restore/{id} — Admin or Employee */
export const restoreHeritageStay = async (id: number): Promise<void> => {
  const response = await api.patch(`/HeritageStays/restore/${id}`);
  return response.data;
};

/** DELETE /api/HeritageStays/{id} — Admin or Employee */
export const deleteHeritageStay = async (id: number): Promise<void> => {
  const response = await api.delete(`/HeritageStays/${id}`);
  return response.data;
};

// ─── Booking Types ────────────────────────────────────────────────────────────

export interface HeritageStayBookingPayload {
  heritageStayId: number;
  startDate: string;       // "YYYY-MM-DD"
  endDate: string;         // "YYYY-MM-DD"
  noOfAdults: number;
  noOfChildren: number;
  noOfElderly: number;
  paymentMethod: 'Online'; // ثابت دائماً
  notes?: string;
}

export interface HeritageStayBookingResponse {
  bookingNumber: number;
  status: string;
  totalAmount?: number;
  [key: string]: any;
}

/** POST /api/Bookings/heritagestay — Tourist with Bearer Token */
export const createHeritageStayBooking = async (
  payload: HeritageStayBookingPayload
): Promise<HeritageStayBookingResponse> => {
  const response = await api.post<HeritageStayBookingResponse>('/Bookings/heritagestay', payload);
  return response.data;
};

// ─── Media Gallery ────────────────────────────────────────────────────────────

export interface StayPhotoItem {
  id: number;
  photoUrl: string;
  title?: string;
  description?: string;
  mediaType?: 0 | 1;   // 0 = Image, 1 = Video
}

/**
 * GET /api/HeritageStays/{id}/photos
 * Fetch the media gallery for a heritage stay (public).
 */
export const getStayPhotos = async (id: number): Promise<StayPhotoItem[]> => {
  const response = await publicApi.get<StayPhotoItem[]>(`/HeritageStays/${id}/photos`);
  return response.data;
};

/**
 * POST /api/HeritageStays/{id}/media
 * Upload a photo/video to the heritage stay gallery.
 * Restricted to Admin / Employee — caller must supply Bearer token via `api`.
 * Keys match PhotoUploadDto: File, Title, Description.
 */
export const uploadStayMedia = async (
  id: number,
  file: File,
  title: string,
  description: string
): Promise<void> => {
  const fd = new FormData();
  fd.append('File', file);
  fd.append('Title', title.trim() || 'معرض الإقامة التراثية');
  fd.append('Description', description.trim());
  await api.post(`/HeritageStays/${id}/media`, fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};
/**
 * POST /api/HeritageStays/update-views-job
 * Trigger the analytics views-count sync job.
 * Requires Admin or Employee Bearer token (injected automatically by api interceptor).
 */
export const triggerViewsJob = async (): Promise<void> => {
  await api.post('/HeritageStays/update-views-job');
};
