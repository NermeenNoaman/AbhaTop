import api from './api';

// ─── Shared Types ────────────────────────────────────────────────────────────

export interface RecentBooking {
  bookingNumber: string;
  touristName: string;
  entityType: string;
  bookingDate: string;
  status: string;
  totalAmount: number;
}

export interface RecentReview {
  touristName: string;
  rate: number;       // Destination rating
  guideRate?: number; // Guide-specific rating (may be absent for non-guide bookings)
  reviewText: string;
  createdAt: string;
}

// ─── Admin Dashboard Types ────────────────────────────────────────────────────

export interface MonthlyRevenue {
  month: string;
  revenue: number;
}

export interface TopDestination {
  id: number;
  titleEn: string;
  titleAr: string;
  mainPhoto: string;
  bookingsCount: number;
  totalRevenue: number;
}

export interface TopTourGuide {
  id: number;
  nameEn: string;
  nameAr: string;
  profilePhoto: string;
  averageRate: number;
  totalReviews: number;
  totalTrips: number;
}

export interface MostBookedHeritageStay {
  id: number;
  titleEn: string;
  titleAr: string;
  bookingsCount: number;
}

export interface SystemAlert {
  key: string;
  message: string;
  severity: 'error' | 'warning' | 'info';
}

export interface AdminDashboardData {
  totalUsers: number;
  totalTourists: number;
  totalTourGuides: number;
  totalEmployees: number;
  pendingTourGuides: number;
  newUsersThisMonth: number;
  newUsersLastMonth: number;
  totalBookings: number;
  activeBookings: number;
  cancelledBookings: number;
  completedBookings: number;
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  totalOrdersRevenue: number;
  totalRevenue: number;
  revenueThisMonth: number;
  revenueLastMonth: number;
  totalDestinations: number;
  totalFestivals: number;
  totalHeritageStays: number;
  totalSouvenirs: number;
  totalTransportations: number;
  totalEquipments: number;
  monthlyRevenue: MonthlyRevenue[];
  topDestinations: TopDestination[];
  topTourGuides: TopTourGuide[];
  mostBookedHeritageStay: MostBookedHeritageStay | null;
  systemAlerts: SystemAlert[];
  recentBookings: RecentBooking[];
}

// ─── Employee Dashboard Types ──────────────────────────────────────────────────

export interface AttentionBooking {
  bookingNumber: string;
  touristName: string;
  entityType: string;
  startDate: string;
  status: string;
  reason: 'Pending' | 'UpcomingSoon' | string;
}

export interface EmployeeDashboardData {
  totalDestinations: number;
  totalFestivals: number;
  totalHeritageStays: number;
  totalSouvenirs: number;
  totalTransportations: number;
  totalEquipments: number;
  totalBookings: number;
  activeBookings: number;
  cancelledBookings: number;
  completedBookings: number;
  pendingBookings: number;
  upcomingBookingsNext7Days: number;
  totalTourists: number;
  totalTourGuides: number;
  pendingTourGuides: number;
  walletBalance: number;
  pendingBalance: number;
  newReviewsThisWeek: number;
  recentReviews: RecentReview[];
  attentionBookings: AttentionBooking[];
  recentBookings: RecentBooking[];
}

// ─── Tour Guide Dashboard Types ───────────────────────────────────────────────

export interface UpcomingTrip {
  entityId: number;
  entityType: string;
  titleEn: string;
  titleAr: string;
  mainPhoto: string;
  startDate: string;
  endDate: string;
  touristName: string;
  status: string;
}

export interface TripNeedingConfirmation {
  bookingNumber: string;
  touristName: string;
  titleEn: string;
  titleAr: string;
  startDate: string;
}

export interface TourGuideDashboardData {
  nameEn: string;
  nameAr: string;
  profilePhoto: string;
  profileCompletionPercentage: number;
  missingProfileFields: string[];
  languagesEn: string;
  languagesAr: string;
  totalTrips: number;
  upcomingTrips: number;
  completedTrips: number;
  activeTrips: number;
  tripsNeedingConfirmation: number;
  totalEarnings: number;
  earningsThisMonth: number;
  walletBalance: number;
  pendingBalance: number;
  subscriptionExpiry: string;
  isSubscriptionActive: boolean;
  isSubscriptionExpiringSoon: boolean;
  averageGuideRate: number;
  totalReviews: number;
  totalDestinations: number;
  totalTourPhotos: number;
  activeChatRooms: number;
  upcomingTripsList: UpcomingTrip[];
  tripsNeedingConfirmationList: TripNeedingConfirmation[];
  recentReviews: RecentReview[];
}

// ─── Service API Calls ────────────────────────────────────────────────────────

export const dashboardService = {
  getAdminDashboard: async (): Promise<AdminDashboardData> => {
    const res = await api.get<AdminDashboardData>('/dashboard/admin');
    return res.data;
  },

  getEmployeeDashboard: async (): Promise<EmployeeDashboardData> => {
    const res = await api.get<EmployeeDashboardData>('/dashboard/employee');
    return res.data;
  },

  getTourGuideDashboard: async (): Promise<TourGuideDashboardData> => {
    const res = await api.get<TourGuideDashboardData>('/dashboard/tourguide');
    return res.data;
  },
};
