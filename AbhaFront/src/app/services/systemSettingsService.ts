import api, { publicApi } from './api';

export interface SystemSettings {
  id: number;
  commissionRate: number;
  startScreen: string;
  vatPercentage: number;
  isGuideSubscriptionRequired?: boolean;
  guideSubscriptionFee?: number;
}

export const systemSettingsService = {
  getSettings: async (): Promise<SystemSettings> => {
    try {
      const response = await publicApi.get('/SystemSettings');
      const data = Array.isArray(response.data) ? response.data[0] : response.data;
      if (data) {
        localStorage.setItem('cached_system_settings', JSON.stringify(data));
      }
      return data;
    } catch (error: any) {
      if (error.response && error.response.status === 404) {
        // Return default settings if none exist yet
        return {
          id: 0,
          commissionRate: 10,
          vatPercentage: 15,
          startScreen: '',
          isGuideSubscriptionRequired: true,
          guideSubscriptionFee: 300
        };
      }
      const cached = localStorage.getItem('cached_system_settings');
      if (cached) return JSON.parse(cached);
      throw error;
    }
  },

  getCachedSettings: (): SystemSettings | null => {
    const cached = localStorage.getItem('cached_system_settings');
    return cached ? JSON.parse(cached) : null;
  },

  updateSettings: async (id: number, settings: Partial<SystemSettings>): Promise<SystemSettings> => {
    const payload = {
      commissionRate: Number(settings.commissionRate),
      vatPercentage: Number(settings.vatPercentage),
      guideSubscriptionFee: Number(settings.guideSubscriptionFee),
      isGuideSubscriptionRequired: Boolean(settings.isGuideSubscriptionRequired)
    };

    console.log("Sending payload:", payload);

    const response = await api.put('/Admin/update-system-settings', payload, {
      headers: { 'Content-Type': 'application/json' },
    });
    
    // Update local cache with the returned updated settings
    localStorage.setItem('cached_system_settings', JSON.stringify(response.data));
    return response.data;
  },

  updateStartScreenMedia: async (file: File): Promise<SystemSettings> => {
    const formData = new FormData();
    formData.append('File', file);

    const response = await api.put('/Admin/update-start-screen', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    
    // Update local cache with the returned updated settings
    localStorage.setItem('cached_system_settings', JSON.stringify(response.data));
    return response.data;
  }
};
