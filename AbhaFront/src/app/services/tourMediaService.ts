import api, { publicApi } from './api';

// ─── Types ──────────────────────────────────────────────────────────────────

export interface TourMediaItem {
  id: number;
  guideId: number;
  photo: string;          // relative path for Image, full Cloudinary URL for Video
  title?: string;
  description?: string;
  mediaType: 'Image' | 'Video';
}

// ─── Public API ─────────────────────────────────────────────────────────────

/** GET /api/TourMedia/guide/{guideId} — Anonymous */
export const getGuideMedia = async (guideId: number): Promise<TourMediaItem[]> => {
  const res = await publicApi.get<TourMediaItem[]>(`/TourMedia/guide/${guideId}`);
  return Array.isArray(res.data) ? res.data : [];
};

// ─── Guide (Authenticated) APIs ─────────────────────────────────────────────

/** GET /api/TourMedia/my-gallery — Bearer Token (guide sees his own media) */
export const getMyGallery = async (): Promise<TourMediaItem[]> => {
  const res = await api.get<TourMediaItem[]>('/TourMedia/my-gallery');
  return Array.isArray(res.data) ? res.data : [];
};

/** PUT /api/TourMedia/update/{id} — JSON body { title, description } */
export const updateTourMedia = async (
  mediaId: number,
  payload: { title: string; description: string }
): Promise<void> => {
  await api.put(`/TourMedia/update/${mediaId}`, payload);
};

/** POST /api/TourMedia/upload — multipart/form-data */
export const uploadTourMedia = async (formData: FormData): Promise<TourMediaItem> => {
  const res = await api.post<TourMediaItem>('/TourMedia/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};

/** DELETE /api/TourMedia/delete/{id} */
export const deleteTourMedia = async (mediaId: number): Promise<void> => {
  await api.delete(`/TourMedia/delete/${mediaId}`);
};
