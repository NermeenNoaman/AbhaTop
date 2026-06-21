import api, { publicApi } from './api';
import { PagedResult } from './festivalService';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface EquipmentDto {
  titleAr: string;
  titleEn: string;
  shortDescriptionAr: string;
  shortDescriptionEn?: string;
  usingTypeAr?: string;
  usingTypeEn?: string;
  hourlyRate?: number;
  dailyRate?: number;
  insuranceAmount: number;
  isActive: boolean;
}

export interface EquipmentResponseDto extends EquipmentDto {
  id: number;
  mainImage?: string;
  photoUrls: string[];
}

export interface CreateEquipmentDto extends EquipmentDto {}
export interface UpdateEquipmentDto extends EquipmentDto {}

export interface EquipmentQueryParameters {
  usingType?: string;
  isActive?: boolean;
  maxHourlyRate?: number;
  maxDailyRate?: number;
  searchTerm?: string;
  sortBy?: string;
  lang?: string;
  isDescending?: boolean;
  pageNumber?: number;
  pageSize?: number;
}

// ─── Service functions ────────────────────────────────────────────────────────

/** GET /api/Equipments  — public, no auth needed */
export const getAllEquipments = async (
  params: EquipmentQueryParameters = {}
): Promise<PagedResult<EquipmentResponseDto>> => {
  const response = await publicApi.get('/Equipments', { params });
  return response.data;
};

/** GET /api/Equipments/{id}  — public, no auth needed */
export const getEquipmentById = async (id: number): Promise<EquipmentResponseDto> => {
  const response = await publicApi.get(`/Equipments/${id}`);
  return response.data;
};

/** Build a FormData object from the equipment DTO + optional File */
function buildEquipmentFormData(data: CreateEquipmentDto | UpdateEquipmentDto, file?: File | null, id?: number): FormData {
  const fd = new FormData();
  if (file) fd.append('PhotoFile', file);
  if (id !== undefined) fd.append('Id', id.toString());
  fd.append('TitleAr', data.titleAr);
  fd.append('TitleEn', data.titleEn);
  fd.append('ShortDescriptionAr', data.shortDescriptionAr);
  if (data.shortDescriptionEn) fd.append('ShortDescriptionEn', data.shortDescriptionEn);
  if (data.usingTypeAr) fd.append('UsingTypeAr', data.usingTypeAr);
  if (data.usingTypeEn) fd.append('UsingTypeEn', data.usingTypeEn);
  if (data.hourlyRate !== undefined) fd.append('HourlyRate', data.hourlyRate.toString());
  if (data.dailyRate !== undefined) fd.append('DailyRate', data.dailyRate.toString());
  fd.append('InsuranceAmount', data.insuranceAmount.toString());
  fd.append('IsActive', data.isActive.toString());
  return fd;
}

/** POST /api/Equipments  — Admin or Employee */
export const createEquipment = async (
  dto: CreateEquipmentDto,
  file?: File | null
): Promise<EquipmentResponseDto> => {
  const fd = buildEquipmentFormData(dto, file);
  const response = await api.post('/Equipments', fd, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return response.data;
};

/** PUT /api/Equipments/{id}  — Admin or Employee */
export const updateEquipment = async (
  id: number,
  dto: UpdateEquipmentDto,
  file?: File | null
): Promise<EquipmentResponseDto> => {
  const fd = buildEquipmentFormData(dto, file, id);
  const response = await api.put(`/Equipments/${id}`, fd, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return response.data;
};

/** GET /api/Equipments/deleted — Admin or Employee */
export const getDeletedEquipments = async (): Promise<EquipmentResponseDto[]> => {
  const response = await api.get('/Equipments/deleted');
  return response.data;
};

/** PATCH /api/Equipments/restore/{id} — Admin or Employee */
export const restoreEquipment = async (id: number): Promise<void> => {
  const response = await api.patch(`/Equipments/restore/${id}`);
  return response.data;
};

/** DELETE /api/Equipments/{id} — Admin or Employee */
export const deleteEquipment = async (id: number): Promise<void> => {
  const response = await api.delete(`/Equipments/${id}`);
  return response.data;
};
