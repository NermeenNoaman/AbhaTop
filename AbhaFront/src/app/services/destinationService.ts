import api from './api';

export interface MediaItem {
  id: number;
  fileUrl: string;
  title?: string;
  description?: string;
  mediaType: 0 | 1;  // 0 = Image, 1 = Video
}

export interface Destination {
  id: number;
  titleAr: string;
  titleEn: string;
  locationAr: string;
  locationEn: string;
  descriptionAr: string;
  descriptionEn: string;
  addressAr?: string;
  addressEn?: string;
  mainPhoto: string;
  mainVideo?: string;
  price: number;
  durationInDays?: number;
  guideId?: number;
  photoUrls?: string[];
  guideName?: string;      // legacy fallback — may still appear in some responses
  guideNameAr?: string;
  guideNameEn?: string;
  guidePhoto?: string;
  activities?: string[];       // e.g. ["غوص", "تخييم", "هايكنج وتنزه"]
  mediaGallery?: MediaItem[];  // rich media gallery from /api/Destinations/{id}/media
}

export const destinationApi = {
  /** GET /api/Destinations - Get all destinations (Public) */
  getAll: async (params?: any) => {
    const response = await api.get('/Destinations', { params });
    return response.data;
  },

  /** GET /api/Destinations/{id} - Get specific destination */
  getById: async (id: number) => {
    const response = await api.get(`/Destinations/${id}`);
    return response.data;
  },

  /** GET /api/Destinations/my-destinations - Get destinations for the logged-in guide */
  getMyDestinations: async () => {
    const response = await api.get<Destination[]>('/Destinations/my-destinations');
    return response.data;
  },

  /** GET /api/Destinations/guide/{guideId} - Get destinations for a specific guide (Public) */
  getByGuideId: async (guideId: number) => {
    const response = await api.get<Destination[]>(`/Destinations/guide/${guideId}`);
    return response.data;
  },

  /** POST /api/Destinations - Create a new destination (multipart/form-data) */
  create: async (data: Partial<Destination>, file: File) => {
    const fd = new FormData();
    
    // Explicitly send fields in PascalCase as expected by .NET DTO
    if (data.titleAr) fd.append('TitleAr', data.titleAr);
    if (data.titleEn) fd.append('TitleEn', data.titleEn);
    if (data.locationAr) fd.append('LocationAr', data.locationAr);
    if (data.locationEn) fd.append('LocationEn', data.locationEn);
    if (data.descriptionAr) fd.append('DescriptionAr', data.descriptionAr);
    if (data.descriptionEn) fd.append('DescriptionEn', data.descriptionEn);
    if (data.price !== undefined) fd.append('Price', data.price.toString());
    
    // PhotoFile is used for both images and videos (Hybrid)
    fd.append('PhotoFile', file);
    
    // Note: MainPhoto and MainVideo are intentionally omitted to leave them null/empty
    // as per backend requirements during creation/update with new files.

    const response = await api.post<Destination>('/Destinations', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  /** PUT /api/Destinations/{id} - Update a destination (multipart/form-data) */
  update: async (id: number, data: Partial<Destination>, file?: File | null) => {
    const fd = new FormData();
    
    if (data.titleAr) fd.append('TitleAr', data.titleAr);
    if (data.titleEn) fd.append('TitleEn', data.titleEn);
    if (data.locationAr) fd.append('LocationAr', data.locationAr);
    if (data.locationEn) fd.append('LocationEn', data.locationEn);
    if (data.descriptionAr) fd.append('DescriptionAr', data.descriptionAr);
    if (data.descriptionEn) fd.append('DescriptionEn', data.descriptionEn);
    if (data.price !== undefined) fd.append('Price', data.price.toString());
    
    // Only append PhotoFile if a new file is provided
    if (file) fd.append('PhotoFile', file);

    const response = await api.put<Destination>(`/Destinations/${id}`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  /** DELETE /api/Destinations/{id} - Delete a destination */
  delete: async (id: number) => {
    const response = await api.delete(`/Destinations/${id}`);
    return response.data;
  },

  /**
   * POST /api/Destinations — Raw FormData version (includes Activities[]).
   * Used by GuideDashboard when the caller builds FormData manually with activities.
   */
  createRaw: async (fd: FormData) => {
    const response = await api.post<Destination>('/Destinations', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  /**
   * PUT /api/Destinations/{id} — Raw FormData version (includes Activities[]).
   * Used by GuideDashboard when the caller builds FormData manually with activities.
   */
  updateRaw: async (id: number, fd: FormData) => {
    const response = await api.put<Destination>(`/Destinations/${id}`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  /**
   * POST /api/Destinations/{id}/media
   * Binds to PhotoUploadDto via [FromForm].
   * Keys are case-sensitive — must match C# property names exactly.
   *   File        → IFormFile  (the raw file)
   *   Title       → string
   *   Description → string
   */
  uploadMedia: async (id: number, file: File, title: string, description: string) => {
    const fd = new FormData();
    fd.append('File', file);                              // ✅ capital F — matches PhotoUploadDto.File
    fd.append('Title', title.trim() || 'معرض الوسائط'); // ✅ matches PhotoUploadDto.Title
    fd.append('Description', description.trim());         // ✅ matches PhotoUploadDto.Description

    const response = await api.post(`/Destinations/${id}/media`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  /**
   * GET /api/Destinations/{id}/photos  ← correct route (not /media)
   * Fetch the full media gallery for a destination.
   */
  getMedia: async (id: number): Promise<MediaItem[]> => {
    const response = await api.get<MediaItem[]>(`/Destinations/${id}/photos`);
    return response.data;
  },

  /**
   * DELETE /api/Destinations/{id}/media/{mediaId}
   * Remove a single media item from the gallery.
   */
  deleteMedia: async (id: number, mediaId: number) => {
    const response = await api.delete(`/Destinations/${id}/media/${mediaId}`);
    return response.data;
  },
};
