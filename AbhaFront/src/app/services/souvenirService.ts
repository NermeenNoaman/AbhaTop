import api, { publicApi } from './api';

export interface Souvenir {
  id: number;
  titleAr: string;
  titleEn: string;
  price: number;
  stock: number;
  mainImage: string;
  typeAr: string;
  typeEn: string;
  rating: number;
}

export interface CreateSouvenirDto {
  titleAr: string;
  titleEn: string;
  price: number;
  stock: number;
  typeAr: string;
  typeEn: string;
}

/** Build a FormData object from the souvenir DTO + optional File */
function buildSouvenirFormData(data: CreateSouvenirDto, file?: File | null, id?: number): FormData {
  const fd = new FormData();
  if (file) {
    fd.append('File', file);
  }
  if (id !== undefined) fd.append('Id', id.toString());
  fd.append('TitleAr', data.titleAr);
  fd.append('TitleEn', data.titleEn);
  fd.append('Price', data.price.toString());
  fd.append('Stock', data.stock.toString());
  fd.append('TypeAr', data.typeAr);
  fd.append('TypeEn', data.typeEn);
  return fd;
}

/** GET /api/Souvenirs — all active souvenirs */
export const getAllSouvenirs = async (): Promise<Souvenir[]> => {
  const response = await publicApi.get('/Souvenirs');
  return response.data;
};

/** GET /api/Souvenirs/deleted — all soft-deleted souvenirs */
export const getDeletedSouvenirs = async (): Promise<Souvenir[]> => {
  const response = await api.get('/Souvenirs/deleted');
  return response.data;
};

/** POST /api/Souvenirs — create new souvenir (multipart/form-data) */
export const createSouvenir = async (data: CreateSouvenirDto, file?: File | null): Promise<Souvenir> => {
  const fd = buildSouvenirFormData(data, file, 0);
  const response = await api.post('/Souvenirs', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

/** PUT /api/Souvenirs/{id} — update souvenir (multipart/form-data) */
export const updateSouvenir = async (id: number, data: CreateSouvenirDto, file?: File | null): Promise<Souvenir> => {
  const fd = buildSouvenirFormData(data, file, id);
  const response = await api.put(`/Souvenirs/${id}`, fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

/** DELETE /api/Souvenirs/{id} — soft-delete souvenir */
export const deleteSouvenir = async (id: number): Promise<void> => {
  await api.delete(`/Souvenirs/${id}`);
};

/** PATCH /api/Souvenirs/restore/{id} — restore a soft-deleted souvenir */
export const restoreSouvenir = async (id: number): Promise<void> => {
  await api.patch(`/Souvenirs/restore/${id}`);
};
