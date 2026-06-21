import api, { publicApi } from './api';
import { PagedResult } from './festivalService'; // Reusing PagedResult interface

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TransportationDto {
  titleEn: string;
  titleAr: string;
  capacity: number;
  isWithDriver: boolean;
  vehcleTypeEn?: string;
  vehcleTypeAr?: string;
  isAvailable: boolean;
  isDeleted: boolean;
}

export interface TransportationResponseDto extends TransportationDto {
  id: number;
  mainImage?: string;
}

export interface CreateTransportationDto extends TransportationDto {}
export interface UpdateTransportationDto extends TransportationDto {}

/** Matches the backend TransportationQueryParameters exactly */
export interface TransportationQueryParameters {
  isWithDriver?: boolean;
  isAvailable?: boolean;
  minCapacity?: number;
  vehicleType?: string;
  searchTerm?: string;
  sortBy?: string; // "capacity_asc", "capacity_desc", "title_asc", "title_desc"
  lang?: string;
  isDescending?: boolean;
  pageNumber?: number;
  pageSize?: number;
}

// ─── Service functions ────────────────────────────────────────────────────────

/** GET /api/Transportations  — public, no auth needed */
export const getAllTransportations = async (
  params: TransportationQueryParameters = {}
): Promise<PagedResult<TransportationResponseDto>> => {
  const response = await publicApi.get('/Transportations', { params });
  return response.data;
};

/** GET /api/Transportations/{id}  — public, no auth needed */
export const getTransportationById = async (id: number): Promise<TransportationResponseDto> => {
  const response = await publicApi.get(`/Transportations/${id}`);
  return response.data;
};

function buildTransportationFormData(data: CreateTransportationDto | UpdateTransportationDto, file?: File | null, id?: number): FormData {
  const fd = new FormData();
  if (file) fd.append('File', file);
  if (id !== undefined) fd.append('Id', id.toString());
  fd.append('TitleAr', data.titleAr);
  fd.append('TitleEn', data.titleEn);
  fd.append('Capacity', data.capacity.toString());
  fd.append('IsWithDriver', data.isWithDriver.toString());
  if (data.vehcleTypeAr) fd.append('VehcleTypeAr', data.vehcleTypeAr);
  if (data.vehcleTypeEn) fd.append('VehcleTypeEn', data.vehcleTypeEn);
  fd.append('IsAvailable', data.isAvailable.toString());
  fd.append('IsDeleted', data.isDeleted.toString());
  return fd;
}

/** POST /api/Transportations  — Admin or Employee */
export const createTransportation = async (
  dto: CreateTransportationDto,
  file?: File | null
): Promise<TransportationResponseDto> => {
  const fd = buildTransportationFormData(dto, file);
  const response = await api.post('/Transportations', fd, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return response.data;
};

/** PUT /api/Transportations/{id}  — Admin or Employee */
export const updateTransportation = async (
  id: number,
  dto: UpdateTransportationDto,
  file?: File | null
): Promise<TransportationResponseDto> => {
  const fd = buildTransportationFormData(dto, file, id);
  const response = await api.put(`/Transportations/${id}`, fd, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return response.data;
};

/** DELETE /api/Transportations/{id}  — Admin or Employee */
export const deleteTransportation = async (id: number): Promise<void> => {
  const response = await api.delete(`/Transportations/${id}`);
  return response.data;
};
