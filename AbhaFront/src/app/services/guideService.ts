import { Mountain, Camera, BookOpen } from 'lucide-react';

export interface Guide {
  id: number;
  name: string;
  nameAr: string;
  rating: number;
  reviews: number;
  verified: boolean;
  available: boolean;
  image: string;
  license: string;
  bio: string;
  bioAr: string;
  languages: string[];
  languagesAr: string[];
  specialties: any[];
  gallery: string[];
  testimonials: any[];
}

const guidesData: Record<string, Guide> = {
  '1': {
    id: 1,
    name: 'Mohammed Al-Qarni',
    nameAr: 'محمد القرني',
    rating: 5,
    reviews: 127,
    verified: true,
    available: true,
    image: '/images/guides/guide1.jpg.jpeg',
    license: '#77432',
    bio: 'With over 15 years of experience guiding tourists through the magnificent mountains of Abha, I have developed an intimate knowledge of every trail, peak, and hidden gem in this stunning region.',
    bioAr: 'مع أكثر من 15 عاماً من الخبرة في إرشاد السياح عبر جبال أبها الرائعة، كونت معرفة عميقة بكل مسار وقمة وجوهرة خفية في هذه المنطقة الساحرة.',
    languages: ['Arabic', 'English', 'French'],
    languagesAr: ['العربية', 'الإنجليزية', 'الفرنسية'],
    specialties: [
      { name: 'Hiking', nameAr: 'المشي الجبلي', icon: Mountain },
      { name: 'Photography', nameAr: 'التصوير', icon: Camera },
      { name: 'History', nameAr: 'التاريخ', icon: BookOpen }
    ],
    gallery: [
      '/images/guides/guide1.jpg.jpeg',
      'https://images.unsplash.com/photo-1634712900413-cecb25c8ebd6?q=80&w=800',
      'https://images.unsplash.com/photo-1636742377324-c0b07a1ea727?q=80&w=800'
    ],
    testimonials: [
      { id: 1, name: 'Sarah J.', text: 'Outstanding knowledge!', textAr: 'معرفة استثنائية بالمنطقة!', rating: 5 },
      { id: 2, name: 'Hans M.', text: 'Very professional.', textAr: 'احترافي جداً في التعامل.', rating: 5 }
    ]
  },
  '2': {
    id: 2,
    name: 'Ahmed Al-Shahrani',
    nameAr: 'أحمد الشهراني',
    rating: 5,
    reviews: 93,
    verified: true,
    available: false,
    image: '/images/guides/guide2.jpg.jpg',
    license: '#88210',
    bio: 'As a historian and cultural enthusiast, I specialize in bringing the rich heritage of Southern Saudi Arabia to life.',
    bioAr: 'بصفتي باحثاً في التاريخ وعاشقاً للثقافة، أتخصص في إحياء التراث الغني لجنوب المملكة العربية السعودية.',
    languages: ['Arabic', 'English', 'Spanish'],
    languagesAr: ['العربية', 'الإنجليزية', 'الإسبانية'],
    specialties: [
      { name: 'History', nameAr: 'التاريخ', icon: BookOpen },
      { name: 'Photography', nameAr: 'التصوير', icon: Camera }
    ],
    gallery: ['/images/guides/guide2.jpg.jpg'],
    testimonials: [
      { id: 1, name: 'Maria R.', text: 'Eye-opening tour!', textAr: 'جولة فتحت آفاقنا على التاريخ!', rating: 5 }
    ]
  },
  '3': {
    id: 3,
    name: 'Khalid Al-Asiri',
    nameAr: 'خالد العسيري',
    rating: 5,
    reviews: 156,
    verified: true,
    available: true,
    image: '/images/guides/guide3.jpg.jpg',
    license: '#99321',
    bio: 'An adrenaline enthusiast and certified adventure sports instructor specializing in extreme mountain adventures.',
    bioAr: 'عاشق للأدرينالين ومدرب معتمد في رياضات المغامرة، متخصص في مغامرات الجبال القاسية.',
    languages: ['Arabic', 'English'],
    languagesAr: ['العربية', 'الإنجليزية'],
    specialties: [
      { name: 'Adventure', nameAr: 'مغامرة', icon: Mountain },
      { name: 'Climbing', nameAr: 'تسلق', icon: Mountain }
    ],
    gallery: ['/images/guides/guide3.jpg.jpg'],
    testimonials: [{ id: 1, name: 'David B.', text: 'Best adventure ever!', textAr: 'أفضل مغامرة خضتها على الإطلاق!', rating: 5 }]
  },
  '4': {
    id: 4,
    name: 'Saleh Al-Omari',
    nameAr: 'صالح العمري',
    rating: 5,
    reviews: 142,
    verified: true,
    available: true,
    image: '/images/guides/guide4.jpg.jpg',
    license: '#44552',
    bio: 'Expert in the local architecture and soul of Abha heritage sites.',
    bioAr: 'خبير في العمارة المحلية وروح المواقع التراثية في أبها.',
    languages: ['Arabic', 'English'],
    languagesAr: ['العربية', 'الإنجليزية'],
    specialties: [{ name: 'Heritage', nameAr: 'تراث', icon: BookOpen }],
    gallery: ['/images/guides/guide4.jpg.jpg'],
    testimonials: [{ id: 1, name: 'Ali H.', text: 'Great storyteller.', textAr: 'راوي قصص رائع.', rating: 5 }]
  },
  '5': {
    id: 5,
    name: 'Noura Al-Shehri',
    nameAr: 'نورة الشهري',
    rating: 5,
    reviews: 210,
    verified: true,
    available: false,
    image: '/images/guides/guide5.jpg.jpeg',
    license: '#55210',
    bio: 'Passionate about preserving and sharing the female perspective of Saudi mountain culture.',
    bioAr: 'شغوفة بالحفاظ على المنظور النسائي لثقافة الجبال السعودية ومشاركته.',
    languages: ['Arabic', 'English'],
    languagesAr: ['العربية', 'الإنجليزية'],
    specialties: [{ name: 'Culture', nameAr: 'ثقافة', icon: BookOpen }],
    gallery: ['/images/guides/guide5.jpg.jpeg'],
    testimonials: [{ id: 1, name: 'Emma W.', text: 'So insightful.', textAr: 'ملهمة ومطلعة جداً.', rating: 5 }]
  },
  '6': {
    id: 6,
    name: 'Faisal Al-Amri',
    nameAr: 'فيصل العمري',
    rating: 4,
    reviews: 78,
    verified: false,
    available: true,
    image: '/images/guides/guide6.jpg.jpg',
    license: '#66778',
    bio: 'Helping you capture the perfect light and landscape of the Asir region.',
    bioAr: 'أساعدك في التقاط الضوء والمناظر الطبيعية المثالية في منطقة عسير.',
    languages: ['Arabic', 'English', 'French'],
    languagesAr: ['العربية', 'الإنجليزية', 'الفرنسية'],
    specialties: [{ name: 'Photography', nameAr: 'تصوير', icon: Camera }],
    gallery: ['/images/guides/guide6.jpg.jpg'],
    testimonials: [{ id: 1, name: 'Jean P.', text: 'Breathtaking spots!', textAr: 'أماكن تخطف الأنفاس!', rating: 5 }]
  },
  '7': {
    id: 7,
    name: 'Bandar Al-Malki',
    nameAr: 'بندر المالكي',
    rating: 5,
    reviews: 65,
    verified: true,
    available: true,
    image: '/images/guides/guide7.jpg.jpg',
    license: '#11223',
    bio: 'Professional climber with deep knowledge of the best routes in Tanomah and beyond.',
    bioAr: 'متسلق محترف بمعرفة عميقة بأفضل طرق التسلق في تنومة وما حولها.',
    languages: ['Arabic', 'English'],
    languagesAr: ['العربية', 'الإنجليزية'],
    specialties: [{ name: 'Climbing', nameAr: 'تسلق', icon: Mountain }],
    gallery: ['/images/guides/guide7.jpg.jpg'],
    testimonials: [{ id: 1, name: 'Sam K.', text: 'Technically superb.', textAr: 'متفوق تقنياً وآمن جداً.', rating: 5 }]
  },
  '8': {
    id: 8,
    name: 'Sarah Al-Qahtani',
    nameAr: 'سارة القحطاني',
    rating: 5,
    reviews: 112,
    verified: true,
    available: true,
    image: '/images/guides/guide8.jpg.jpg',
    license: '#88990',
    bio: 'Taking you on a culinary journey through the flavors of Southern Arabia.',
    bioAr: 'نأخذك في رحلة طهي عبر نكهات جنوب الجزيرة العربية.',
    languages: ['Arabic', 'English'],
    languagesAr: ['العربية', 'الإنجليزية'],
    specialties: [{ name: 'Cuisine', nameAr: 'مأكولات', icon: BookOpen }],
    gallery: ['/images/guides/guide8.jpg.jpg'],
    testimonials: [{ id: 1, name: 'Lucas T.', text: 'Delicious experience!', textAr: 'تجربة طعام لذيذة جداً!', rating: 5 }]
  }
};

export const guideService = {
  getAllGuides: () => Object.values(guidesData),
  getGuideById: (id: string | number) => {
    if (!id) return null;
    return guidesData[id.toString()] || null;
  }
};

// ===== Guide Profile API =====
import api, { publicApi } from './api';

export interface CompleteProfilePayload {
  bioAr: string;
  bioEn: string;
  tourismlicense: string;
  idphoto: string;
  languagesAr: string[];
  languagesEn: string[];
  coverageAreaAr: string[];
  coverageAreaEn: string[];
  specializationsAr: string[];
  specializationsEn: string[];
  nameAr: string;
  nameEn: string;
  profilePhoto: string;
  licenseFile: string;
}

export interface GuideStatusResponse {
  status: 'NeedData' | 'NeedPayment' | 'WaitingAdmin' | 'ActiveGuide';
  redirectTo?: string;
}

// Response when Admin/Employee calls GET /api/Guide/profile/{id}
export interface GuideProfileAdminView {
  guideId?: number;
  userId?: string;
  nameAr?: string;
  bioAr?: string;
  idphoto?: string;          // C#: Idphoto
  tourismlicense?: string;   // C#: Tourismlicense
  languagesAr?: string[];
  coverageAreaAr?: string[];
  specializationsAr?: string[];
  userPhone?: string;        // C#: UserPhone
  startSubscription?: string;
  subscriptionExpiry?: string;
  isApproved?: boolean;
}

// Response when TourGuide calls GET /api/Guide/profile/{id} (self)
export interface GuideProfileSelfView {
  guideId?: number;
  nameAr?: string;
  nameEn?: string;
  bioAr?: string;
  bioEn?: string;
  languagesAr?: string[];
  languagesEn?: string[];
  specializationsAr?: string[];
  specializationsEn?: string[];
  coverageAreaAr?: string[];
  coverageAreaEn?: string[];
  tourismlicense?: string;
  profilePhoto?: string;
  status?: string;
  startSubscription?: string;
  subscriptionExpiry?: string;
  userPhone?: string;
  isAvailable?: boolean; // Added for status toggle
  IsAvailable?: boolean;
  photos?: string[];         // C#: Photos (tour photos)
}

// Response when Tourist/Visitor calls GET /api/Guide/profile/{id}
export interface GuideProfilePublicView {
  guideId?: number;
  nameAr?: string;
  nameEn?: string;
  bioAr?: string;
  bioEn?: string;
  languagesAr?: string[];
  languagesEn?: string[];
  specializationsAr?: string[];
  specializationsEn?: string[];
  tourismlicense?: string;
  profilePhoto?: string;
  status?: string;
  isAvailable?: boolean; // Added for status toggle
  IsAvailable?: boolean;
  photos?: string[];
}

// Union type for backward compat
export type GuideProfileResponse = GuideProfileAdminView & GuideProfileSelfView & GuideProfilePublicView;

// For Admin 'All Guides' list — also used for public guides page
export interface AdminGuideItem {
  guideId: number;
  userId?: string;
  nameAr?: string;
  nameEn?: string;
  bioAr?: string;
  bioEn?: string;
  profilePhoto?: string;
  status?: boolean | string;   // API returns boolean true/false
  isAvailable?: boolean;
  IsAvailable?: boolean;
  isApproved?: boolean;
  languagesAr?: string[];
  languagesEn?: string[];
  specializationsAr?: string[];
  specializationsEn?: string[];
  userPhone?: string;
}

export interface PendingGuide {
  userId: string;
  guideId?: number;
  fullName: string;
  nameAr?: string;
  nameEn?: string;
  bioAr?: string;
  bioEn?: string;
  profilePhoto?: string;
  tourismLicense?: string;
  tourismLicensePDF?: string;
  tourismlicensePDF?: string;
  tourismlicense?: string;     // exact backend key (all lowercase)

  idNumber?: string;
  IDnumber?: string;
  idnumber?: string;
  idPhoto?: string;          // backend key: idPhoto
  tourismLicenseFile?: string; // backend key: tourismLicenseFile

  languages?: string[] | string;
  languagesAr?: string[] | string;
  coverageArea?: string[] | string;
  coverageAreaAr?: string[] | string;
  specializations?: string[] | string;
  specializationsAr?: string[] | string;
  userPhone?: string;
  startSubscription?: string;
  subscriptionExpiry?: string;
  message?: string;
  createdAt?: string;
  email?: string;
  phoneNumber?: string;
}

export const isAvailable = (guide: any) => guide.isAvailable == true || guide.IsAvailable == true;

export const guideApi = {
  /** GET /api/Guide/check-my-status - Check guide status after login */
  checkMyStatus: async (): Promise<GuideStatusResponse> => {
    const response = await api.get<GuideStatusResponse>('/Guide/check-my-status');
    return response.data;
  },

  /** GET /api/Guide/my-profile-data - Get saved profile data for auto-fill */
  getMyProfileData: async (): Promise<any> => {
    const response = await api.get('/Guide/my-profile-data');
    return response.data;
  },

  /** GET /api/Guide/my-profile-data - Get logged-in guide's profile */
  getMyProfile: async (): Promise<GuideProfileResponse> => {
    const response = await api.get<GuideProfileResponse>('/Guide/my-profile-data');
    return response.data;
  },

  /** POST /api/Guide/complete-profile - Submit profile data as FormData */
  completeProfile: async (formData: FormData) => {
    const response = await api.post('/Guide/complete-profile', formData);
    return response.data;
  },

  /** PUT /api/Guide/update-my-profile - Update existing profile data */
  updateMyProfile: async (formData: FormData) => {
    const response = await api.put('/Guide/update-my-profile', formData);
    return response.data;
  },

  /** POST /api/Guide/pay-subscription - Pay registration fee */
  paySubscription: async () => {
    const response = await api.post('/Guide/pay-subscription');
    return response.data;
  },

  /** GET /api/Guide/profile/{id} - Get guide profile (role-aware) */
  getProfile: async (id: string | number): Promise<GuideProfileResponse> => {
    const response = await api.get<GuideProfileResponse>(`/Guide/profile/${id}`);
    return response.data;
  },

  /** PATCH /api/Guide/update-status - Update availability status (TourGuide only) */
  updateStatus: async (isAvailable: boolean) => {
    // ✅ Sends formal DTO matching backend C# StatusUpdateDto: { isAvailable: bool }
    const response = await api.patch('/Guide/update-status', { isAvailable });
    return response.data;
  },

  /**
   * GET /api/Guide/my-profile-data — reads isAvailable as a guaranteed boolean.
   * Returns true | false | null (null = field missing from response).
   */
  getMyAvailability: async (): Promise<boolean | null> => {
    try {
      const response = await api.get<any>('/Guide/my-profile-data', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      const d = response?.data;
      if (!d) return null;
      // handle both camelCase and PascalCase serialisation from C#
      if (typeof d.isAvailable === 'boolean') return d.isAvailable;
      if (typeof d.IsAvailable === 'boolean') return d.IsAvailable;
      return null; // field genuinely absent — do NOT default to false
    } catch {
      return null; // network / auth error — caller handles the null
    }
  },

  /** GET /api/Guide/all-guides - Get all approved guides (Admin/Employee/Public) */
  getAllGuides: async (): Promise<AdminGuideItem[]> => {
    const response = await api.get('/Guide/all-guides');
    return response.data;
  },

  getPendingGuides: async (): Promise<PendingGuide[]> => {
    const response = await api.get<PendingGuide[]>('/Admin/pending-guides');
    return response.data;
  },

  approveGuide: async (userId: string) => {
    const response = await api.post(`/Admin/approve/${userId}`);
    return response.data;
  },

  rejectGuide: async (userId: string) => {
    const response = await api.post(`/Admin/reject/${userId}`);
    return response.data;
  },

  filterGuides: async (params: { language?: string; specialization?: string; onlyAvailable?: boolean; name?: string }): Promise<AdminGuideItem[]> => {
    const apiParams: any = {
      language: params.language,
      specialization: params.specialization,
      name: params.name,
      isAvailable: params.onlyAvailable !== undefined ? params.onlyAvailable : false
    };

    const response = await publicApi.get<AdminGuideItem[]>('/Guide/filter-guides', { params: apiParams });
    return response.data;
  },

  /** GET /api/Guide/all-guides - Get all approved guides for public view */
  allGuidesPublic: async () => {
    const response = await publicApi.get<AdminGuideItem[]>('/Guide/all-guides');
    return response.data;
  },

  /** GET /api/Guide/profile/{id} - Get specific guide profile for public view */
  getPublicProfile: async (id: string | number) => {
    const response = await publicApi.get<AdminGuideItem>(`/Guide/profile/${id}`);
    return response.data;
  },

  /** DELETE /api/Guide/admin-delete-guide/{guideId} - Delete guide (Admin/Employee only) */
  adminDeleteGuide: async (guideId: number) => {
    const response = await api.delete(`/Guide/admin-delete-guide/${guideId}`);
    return response.data;
  },
};
