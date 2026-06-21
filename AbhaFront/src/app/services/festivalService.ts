import api, { publicApi } from './api';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface FestivalResponseDto {
  id: number;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  locationAr: string;
  locationEn: string;
  ageRange: string;
  image: string;
  ticketPrice: number;
  startDate: string;
  endDate: string;
  photoUrls: string[];
}

export interface CreateFestivalDto {
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  locationAr: string;
  locationEn: string;
  ageRange: string;
  ticketPrice: number;
  startDate: string;
  endDate: string;
}

export type UpdateFestivalDto = CreateFestivalDto;

/** Helper to build FormData from a festival DTO and an optional file */
const buildFestivalFormData = (dto: CreateFestivalDto, file?: File): FormData => {
  const fd = new FormData();
  if (file) fd.append('File', file);
  fd.append('TitleAr', dto.titleAr);
  fd.append('TitleEn', dto.titleEn);
  fd.append('DescriptionAr', dto.descriptionAr);
  fd.append('DescriptionEn', dto.descriptionEn);
  fd.append('LocationAr', dto.locationAr);
  fd.append('LocationEn', dto.locationEn);
  fd.append('AgeRange', dto.ageRange ? dto.ageRange.toString() : '');
  fd.append('TicketPrice', dto.ticketPrice ? dto.ticketPrice.toString() : '');
  fd.append('StartDate', dto.startDate);
  fd.append('EndDate', dto.endDate);
  return fd;
};

/** Matches the backend FestivalQueryParameters exactly */
export interface FestivalQueryParameters {
  searchTerm?:   string;
  location?:     string;
  minPrice?:     number;
  maxPrice?:     number;
  fromDate?:     string;   // ISO date string, e.g. "2026-07-01"
  toDate?:       string;
  sortBy?:       string;   // e.g. "ticketPrice", "startDate", "titleEn"
  isDescending?: boolean;
  lang?:         string;   // "ar" | "en"
  pageNumber?:   number;
  pageSize?:     number;
}

export interface PagedResult<T> {
  data: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
}

// ─── Service functions ────────────────────────────────────────────────────────

/** GET /api/Festivals  — public, no auth needed */
export const getAllFestivals = async (
  params: FestivalQueryParameters = {}
): Promise<PagedResult<FestivalResponseDto>> => {
  const response = await publicApi.get('/Festivals', { params });
  return response.data;
};

/** GET /api/Festivals/deleted  — Admin or Employee */
export const getDeletedFestivals = async (): Promise<FestivalResponseDto[]> => {
  const response = await api.get('/Festivals/deleted');
  return response.data;
};

/** GET /api/Festivals/{id}  — public, no auth needed */
export const getFestivalById = async (id: number): Promise<FestivalResponseDto> => {
  const response = await publicApi.get(`/Festivals/${id}`);
  return response.data;
};

/** POST /api/Festivals  — Admin or Employee */
export const createFestival = async (dto: CreateFestivalDto, file: File): Promise<FestivalResponseDto> => {
  const formData = buildFestivalFormData(dto, file);
  const response = await api.post('/Festivals', formData);
  return response.data;
};

/** PUT /api/Festivals/{id}  — Admin or Employee */
export const updateFestival = async (
  id: number,
  dto: UpdateFestivalDto,
  file?: File
): Promise<FestivalResponseDto> => {
  const formData = buildFestivalFormData(dto, file);
  const response = await api.put(`/Festivals/${id}`, formData);
  return response.data;
};

/** DELETE /api/Festivals/{id}  — Admin or Employee */
export const deleteFestival = async (id: number): Promise<void> => {
  await api.delete(`/Festivals/${id}`);
};

/** PATCH /api/Festivals/restore/{id}  — Admin or Employee */
export const restoreFestival = async (id: number): Promise<void> => {
  await api.patch(`/Festivals/restore/${id}`);
};

// ─── Media Gallery ────────────────────────────────────────────────────────────

export interface FestivalMediaDto {
  id: number;
  photoUrl: string;
  title?: string;
  description?: string;
  mediaType: number; // 0 for Image, 1 for Video
}

/** GET /api/Festivals/{id}/photos */
export const getFestivalGallery = async (festivalId: number): Promise<FestivalMediaDto[]> => {
  const response = await api.get(`/Festivals/${festivalId}/photos`);
  return response.data;
};

/** POST /api/Festivals/{id}/media */
export const uploadFestivalMedia = async (festivalId: number, file: File, title?: string, description?: string): Promise<any> => {
  const formData = new FormData();
  // 🎯 CRITICAL FIX: The key must be exactly "File" with a capital 'F'
  formData.append('File', file);
  formData.append('Title', title || '');
  formData.append('Description', description || '');

  const response = await api.post(`/Festivals/${festivalId}/media`, formData);
  return response.data;
};

/** DELETE /api/Festivals/{id}/media/{mediaId} */
export const deleteFestivalMedia = async (festivalId: number, mediaId: number): Promise<void> => {
  await api.delete(`/Festivals/${festivalId}/media/${mediaId}`);
};
