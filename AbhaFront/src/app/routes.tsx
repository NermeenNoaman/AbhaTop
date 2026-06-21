import { createBrowserRouter } from "react-router";
import Home from "./pages/Home";
import AllCars from "./pages/AllCars";
import AllGear from "./pages/AllGear";
import FullStore from "./pages/FullStore";
import GuideProfile from "./pages/GuideProfile";
import GuidesPage from "./pages/GuidesPage";
import HeritageStays from "./pages/HeritageStays";
import AllFestivals from "./pages/AllFestivals";
import AllDestinations from "./pages/AllDestinations";
import DestinationDetail from "./pages/DestinationDetail";
import FestivalDetail from "./pages/FestivalDetail";
import ActivityDetail from "./pages/ActivityDetail";
import StayDetail from "./pages/StayDetail";
import Login from "./pages/Login";
import SignUp from "./pages/SignUp";
import Profile from "./pages/Profile";
import GuideCompleteProfile from "./pages/GuideCompleteProfile";
import GuidePayment from "./pages/GuidePayment";
import GuideWaiting from "./pages/GuideWaiting";
import GuideDashboard from "./pages/GuideDashboard";
import GuideDashboardHome from "./pages/guide/GuideDashboardHome";
import Chat from "./pages/Chat";
import PaymentCallback from "./pages/PaymentCallback";
import MainLayout from "./components/MainLayout";
import { lazy } from 'react';

const AdminLayout = lazy(() => import("./components/AdminLayout"));
const GuideLayout = lazy(() => import("./components/GuideLayout"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminSouvenirs = lazy(() => import("./pages/admin/AdminSouvenirs"));
const AdminSystemSettings = lazy(() => import("./pages/admin/AdminSystemSettings"));
const AdminEmployees = lazy(() => import("./pages/admin/AdminEmployees"));
const AdminGuideRequests = lazy(() => import("./pages/admin/AdminGuideRequests"));
const AdminAllGuides = lazy(() => import("./pages/admin/AdminAllGuides"));
const AdminFestivals = lazy(() => import("./pages/admin/AdminFestivals"));
const AdminHeritageStays = lazy(() => import("./pages/admin/AdminHeritageStays"));
const AdminEquipments = lazy(() => import("./pages/admin/AdminEquipments"));
const AdminTransportations = lazy(() => import("./pages/admin/AdminTransportations"));
const AdminChatMonitor = lazy(() => import("./pages/admin/AdminChatMonitor"));
const AdminOrders = lazy(() => import("./pages/admin/AdminOrders"));
const AdminWalletRequests = lazy(() => import("./pages/admin/AdminWalletRequests"));
const AdminAbroadDestinations = lazy(() => import("./pages/admin/AdminAbroadDestinations"));
const AllAbroadDestinations = lazy(() => import("./pages/AllAbroadDestinations"));
const AbroadDestinationDetail = lazy(() => import("./pages/AbroadDestinationDetail"));
const EmployeeDashboard = lazy(() => import("./pages/employee/EmployeeDashboard"));
const GuideWalletPage = lazy(() => import("./pages/guide/GuideWallet"));
const GuideTourGallery = lazy(() => import("./pages/guide/GuideTourGallery"));
const GuideBookings = lazy(() => import("./pages/guide/GuideBookings"));
const ChangePasswordPage = lazy(() => import("./pages/shared/ChangePasswordPage"));
const AdminBookings = lazy(() => import("./pages/admin/AdminBookings"));
const TouristBookings = lazy(() => import("./pages/tourist/TouristBookings"));

export const router = createBrowserRouter([
  // ── Public / Tourist ─────────────────────────────────────────────────────
  {
    path: "/",
    Component: MainLayout,
    children: [
      { index: true, Component: Home },
      { path: "destinations", Component: AllDestinations },
      { path: "abroad-destinations", Component: AllAbroadDestinations },
      { path: "abroad-destination/:id/:slug?", Component: AbroadDestinationDetail },
      { path: "destination/:id/:slug?", Component: DestinationDetail },
      { path: "guides", Component: GuidesPage },
      { path: "guide/:id/:slug?", Component: GuideProfile },
      { path: "guide-profile/:id/:slug?", Component: GuideProfile },
      { path: "heritage-stays", Component: HeritageStays },
      { path: "heritage-stay/:id/:slug?", Component: StayDetail },
      { path: "festivals", Component: AllFestivals },
      { path: "festival/:id/:slug?", Component: FestivalDetail },
      { path: "activity/:id", Component: ActivityDetail },
      { path: "cars", Component: AllCars },
      { path: "gear", Component: AllGear },
      { path: "store", Component: FullStore },
      { path: "login", Component: Login },
      { path: "signup", Component: SignUp },
      { path: "profile", Component: Profile },
      { path: "guide/complete-profile", Component: GuideCompleteProfile },
      { path: "guide/payment", Component: GuidePayment },
      { path: "guide/waiting", Component: GuideWaiting },
      { path: "chat", Component: Chat },
      { path: "payment-callback", Component: PaymentCallback },
      { path: "bookings", Component: TouristBookings },
    ]
  },

  // ── Admin ─────────────────────────────────────────────────────────────────
  {
    path: "/admin",
    Component: AdminLayout,
    children: [
      { index: true, Component: AdminDashboard },
      { path: "souvenirs", Component: AdminSouvenirs },
      { path: "settings", Component: AdminSystemSettings },
      { path: "employees", Component: AdminEmployees },
      { path: "guide-requests", Component: AdminGuideRequests },
      { path: "guides", Component: AdminAllGuides },
      { path: "festivals", Component: AdminFestivals },
      { path: "heritage-stays", Component: AdminHeritageStays },
      { path: "equipments", Component: AdminEquipments },
      { path: "transportations", Component: AdminTransportations },
      { path: "chat", Component: Chat },
      { path: "chat-monitor", Component: AdminChatMonitor },
      { path: "chat-monitor/:roomId", Component: AdminChatMonitor },
      { path: "orders", Component: AdminOrders },
      { path: "wallet-requests", Component: AdminWalletRequests },
      { path: "change-password", Component: ChangePasswordPage },
      { path: "bookings", Component: AdminBookings },
      { path: "abroad-destinations", Component: AdminAbroadDestinations },
    ]
  },

  // ── Employee ──────────────────────────────────────────────────────────────
  {
    path: "/employee",
    Component: AdminLayout,
    children: [
      { index: true, Component: EmployeeDashboard },
      { path: "dashboard", Component: EmployeeDashboard },
      { path: "guides", Component: AdminAllGuides },
      { path: "souvenirs", Component: AdminSouvenirs },
      { path: "festivals", Component: AdminFestivals },
      { path: "heritage-stays", Component: AdminHeritageStays },
      { path: "equipments", Component: AdminEquipments },
      { path: "transportations", Component: AdminTransportations },
      { path: "chat", Component: Chat },
      { path: "chat-monitor", Component: AdminChatMonitor },
      { path: "chat-monitor/:roomId", Component: AdminChatMonitor },
      { path: "orders", Component: AdminOrders },
      { path: "wallet-requests", Component: AdminWalletRequests },
      { path: "change-password", Component: ChangePasswordPage },
      { path: "bookings", Component: AdminBookings },
      { path: "abroad-destinations", Component: AdminAbroadDestinations },
    ]
  },

  // ── Guide ─────────────────────────────────────────────────────────────────
  {
    path: "/guide",
    Component: GuideLayout,
    children: [
      { path: "dashboard",       Component: GuideDashboardHome },  // ⭅ Main home after login
      { path: "profile",         Component: GuideDashboard },       // ⭅ Profile settings (separate page)
      { path: "destinations",    Component: GuideDashboard },
      { path: "messages",        Component: GuideDashboard },
      { path: "wallet",          Component: GuideWalletPage },
      { path: "gallery",         Component: GuideTourGallery },
      { path: "bookings",        Component: GuideBookings },
      { path: "change-password", Component: ChangePasswordPage },
    ]
  }
]);