import { useState, useEffect } from 'react';
import { useLocation } from 'react-router';
import { Loader2, User, Globe, MapPin, Award, FileText, Camera, BadgeCheck, Zap, Calendar, Phone, Edit2, Save, X, CheckCircle2, Map, Plus, Trash2, MoreVertical, MessageCircle, Images, UploadCloud, ShieldAlert } from 'lucide-react';
import { getFullImageUrl } from '../services/api';
import { guideApi } from '../services/guideService';
import { destinationApi, Destination, MediaItem } from '../services/destinationService';
import { GuideChatSection } from '../components/GuideChatSection';
import Select from 'react-select';
import type { MultiValue, StylesConfig } from 'react-select';

// ── Activity options for Destination Multi-select ────────────────────────
const ACTIVITY_OPTIONS: OptionType[] = [
  { value: 'غوص',              label: 'غوص' },
  { value: 'تخييم',            label: 'تخييم' },
  { value: 'هايكنج وتنزه',      label: 'هايكنج وتنزه' },
  { value: 'تسلق الجبال',       label: 'تسلق الجبال' },
  { value: 'طيران شراعي',       label: 'طيران شراعي' },
  { value: 'جولات ثقافية',      label: 'جولات ثقافية' },
];

interface OptionType { value: string; label: string; }

// Options (Copied from GuideCompleteProfile for consistency)
const languageOptionsAr: OptionType[] = [
  { value: 'الإنجليزية', label: 'الإنجليزية' },
  { value: 'الصينية', label: 'الصينية' },
  { value: 'الإسبانية', label: 'الإسبانية' },
  { value: 'العربية', label: 'العربية' },
  { value: 'الهندية', label: 'الهندية' },
  { value: 'الفرنسية', label: 'الفرنسية' },
  { value: 'البنغالية', label: 'البنغالية' },
  { value: 'البرتغالية', label: 'البرتغالية' },
  { value: 'الروسية', label: 'الروسية' },
  { value: 'الأردية', label: 'الأردية' },
  { value: 'الإندونيسية', label: 'الإندونيسية' },
  { value: 'الألمانية', label: 'الألمانية' },
  { value: 'اليابانية', label: 'اليابانية' },
  { value: 'السواحيلية', label: 'السواحيلية' },
  { value: 'الماراثية', label: 'الماراثية' },
  { value: 'التيلجو', label: 'التيلجو' },
  { value: 'التركية', label: 'التركية' },
  { value: 'التاميلية', label: 'التاميلية' },
  { value: 'الكورية', label: 'الكورية' },
  { value: 'الفيتنامية', label: 'الفيتنامية' },
];

const languageOptionsEn: OptionType[] = [
  { value: 'English', label: 'English' },
  { value: 'Chinese', label: 'Chinese' },
  { value: 'Spanish', label: 'Spanish' },
  { value: 'Arabic', label: 'Arabic' },
  { value: 'Hindi', label: 'Hindi' },
  { value: 'French', label: 'French' },
  { value: 'Bengali', label: 'Bengali' },
  { value: 'Portuguese', label: 'Portuguese' },
  { value: 'Russian', label: 'Russian' },
  { value: 'Urdu', label: 'Urdu' },
  { value: 'Indonesian', label: 'Indonesian' },
  { value: 'German', label: 'German' },
  { value: 'Japanese', label: 'Japanese' },
  { value: 'Swahili', label: 'Swahili' },
  { value: 'Marathi', label: 'Marathi' },
  { value: 'Telugu', label: 'Telugu' },
  { value: 'Turkish', label: 'Turkish' },
  { value: 'Tamil', label: 'Tamil' },
  { value: 'Korean', label: 'Korean' },
  { value: 'Vietnamese', label: 'Vietnamese' },
];
const coverageOptionsAr: OptionType[] = [
  { value: 'أبها', label: 'أبها' }, { value: 'خميس مشيط', label: 'خميس مشيط' },
  { value: 'النماص', label: 'النماص' }, { value: 'تنومة', label: 'تنومة' },
  { value: 'السودة', label: 'السودة' }, { value: 'رجال ألمع', label: 'رجال ألمع' },
  { value: 'المجاردة', label: 'المجاردة' }, { value: 'بلقرن', label: 'بلقرن' },
  { value: 'جازان', label: 'جازان' }, { value: 'فرسان', label: 'فرسان' },
  { value: 'الباحة', label: 'الباحة' }, { value: 'الطائف', label: 'الطائف' },
];
const coverageOptionsEn: OptionType[] = [
  { value: 'Abha', label: 'Abha' }, { value: 'Khamis Mushait', label: 'Khamis Mushait' },
  { value: 'Al-Namas', label: 'Al-Namas' }, { value: 'Tanomah', label: 'Tanomah' },
  { value: 'Al-Soudah', label: 'Al-Soudah' }, { value: 'Rijal Almaa', label: 'Rijal Almaa' },
  { value: 'Al-Majardah', label: 'Al-Majardah' }, { value: 'Balqarn', label: 'Balqarn' },
];
const specOptionsAr: OptionType[] = [
  { value: 'تاريخ إسلامي', label: 'تاريخ إسلامي' }, { value: 'آثار قديمة', label: 'آثار قديمة' },
  { value: 'غوص', label: 'غوص' }, { value: 'سفاري', label: 'سفاري' },
  { value: 'تخييم', label: 'تخييم' }, { value: 'سياحة تاريخية', label: 'سياحة تاريخية' },
  { value: 'مغامرات جبلية', label: 'مغامرات جبلية' }, { value: 'تصوير', label: 'تصوير' },
  { value: 'طبيعة', label: 'طبيعة' },
];
const specOptionsEn: OptionType[] = [
  { value: 'Islamic History', label: 'Islamic History' }, { value: 'Ancient Ruins', label: 'Ancient Ruins' },
  { value: 'Diving', label: 'Diving' }, { value: 'Safari', label: 'Safari' },
  { value: 'Camping', label: 'Camping' }, { value: 'Historical Tourism', label: 'Historical Tourism' },
  { value: 'Mountain Adventures', label: 'Mountain Adventures' }, { value: 'Photography', label: 'Photography' },
  { value: 'Nature', label: 'Nature' },
];

const locationsList = [
  { ar: "جازان", en: "Jazan" },
  { ar: "فرسان", en: "Farasan" },
  { ar: "رجال ألمع", en: "Rijal Almaa" },
  { ar: "الباحة", en: "Al-Baha" },
  { ar: "الطائف", en: "Taif" },
  { ar: "مكة المكرمة", en: "Makkah" },
  { ar: "المدينة المنورة", en: "Madinah" },
  { ar: "العلا", en: "Al-Ula" },
  { ar: "حائل", en: "Hail" },
  { ar: "تبوك", en: "Tabuk" },
  { ar: "الأحساء", en: "Al-Ahsa" },
  { ar: "الدرعية", en: "Diriyah" },
  { ar: "نجران", en: "Najran" }
];

const selectStyles: StylesConfig<OptionType, true> = {
  control: (base, state) => ({
    ...base,
    backgroundColor: '#fff',
    borderColor: state.isFocused ? 'var(--nature-green)' : '#d1d5db',
    borderRadius: '0.75rem',
    boxShadow: state.isFocused ? '0 0 0 2px rgba(46, 125, 50, 0.2)' : 'none',
    '&:hover': { borderColor: 'var(--nature-green)' },
  }),
  multiValue: (base) => ({
    ...base,
    backgroundColor: 'rgba(46, 125, 50, 0.1)',
    borderRadius: '0.5rem',
  }),
  multiValueLabel: (base) => ({
    ...base, color: 'var(--nature-green)', fontWeight: 600,
  }),
};

const CITIES = [
  { valueAr: 'جازان', valueEn: 'Jazan', label: 'جازان' },
  { valueAr: 'فرسان', valueEn: 'Farasan', label: 'فرسان' },
  { valueAr: 'رجال ألمع', valueEn: 'Rijal Almaa', label: 'رجال ألمع' },
  { valueAr: 'الباحة', valueEn: 'Al-Baha', label: 'الباحة' },
  { valueAr: 'الطائف', valueEn: 'Taif', label: 'الطائف' },
  { valueAr: 'مكة المكرمة', valueEn: 'Makkah', label: 'مكة المكرمة' },
  { valueAr: 'المدينة المنورة', valueEn: 'Madinah', label: 'المدينة المنورة' },
  { valueAr: 'العلا', valueEn: 'Al-Ula', label: 'العلا' },
  { valueAr: 'حائل', valueEn: 'Hail', label: 'حائل' },
  { valueAr: 'تبوك', valueEn: 'Tabuk', label: 'تبوك' },
  { valueAr: 'الإحساء', label: 'الإحساء', valueEn: 'Al-Ahsa' },
  { valueAr: 'الدرعية', valueEn: 'Diriyah', label: 'الدرعية' },
  { valueAr: 'نجران', valueEn: 'Najran', label: 'نجران' },
];

const toArr = (v: string[] | string | undefined): string[] => {
  if (!v) return [];
  if (Array.isArray(v)) return v;
  return v.includes(',') ? v.split(',').map(s => s.trim()) : [v];
};

const toOptions = (arr: any) => {
  if (!arr) return [];
  const items = toArr(arr);
  return items.map((s: string) => ({ value: s, label: s }));
};

const TagList = ({ items, color }: { items?: string[] | string, color: string }) => {
  const arr = toArr(items);
  if (arr.length === 0) return <span className="text-gray-400 text-sm">غير محدد</span>;
  const colors: Record<string, string> = {
    green: 'bg-green-100 text-green-700',
    blue: 'bg-blue-100 text-blue-700',
    orange: 'bg-orange-100 text-orange-700',
    purple: 'bg-purple-100 text-purple-700',
  };
  return (
    <div className="flex flex-wrap gap-2">
      {arr.map((item, i) => (
        <span key={i} className={`px-3 py-1.5 rounded-xl text-xs font-bold ${colors[color]}`}>{item}</span>
      ))}
    </div>
  );
};

const InfoCard = ({ icon: Icon, label, children, onEdit }: { icon: any, label: string, children: React.ReactNode, onEdit?: () => void }) => (
  <div className="bg-gray-50 rounded-2xl p-5 border border-gray-100 relative group">
    <div className="flex items-center justify-between mb-3">
      <div className="flex items-center gap-2">
        <Icon className="w-4 h-4 text-gray-400" />
        <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">{label}</span>
      </div>
      {onEdit && (
        <button onClick={onEdit} className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-200 rounded-lg text-gray-400">
          <Edit2 className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
    {children}
  </div>
);

const fmtDate = (d: any) => {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('ar-SA', { day: 'numeric', month: 'long', year: 'numeric' });
};

export default function GuideDashboard() {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [guideStatus, setGuideStatus] = useState<'Available' | 'Busy'>('Busy');
  const [toggling, setToggling] = useState(false);

  const location = useLocation();
  const getActiveTab = (pathname: string): 'profile' | 'destinations' | 'messages' => {
    if (pathname.includes('destinations')) return 'destinations';
    if (pathname.includes('messages')) return 'messages';
    return 'profile';
  };
  const [activeTab, setActiveTab] = useState<'profile' | 'destinations' | 'messages'>(
    getActiveTab(location.pathname)
  );

  useEffect(() => {
    setActiveTab(getActiveTab(location.pathname));
  }, [location.pathname]);

  // Destinations State
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [destLoading, setDestLoading] = useState(false);
  const [isDestModalOpen, setIsDestModalOpen] = useState(false);
  const [editingDest, setEditingDest] = useState<Destination | null>(null);
  const [destSubmitting, setDestSubmitting] = useState(false);
  const [destFormData, setDestFormData] = useState<Partial<Destination>>({
    titleAr: '', titleEn: '', locationAr: '', locationEn: '', descriptionAr: '', descriptionEn: '', price: 0
  });
  const [destFile, setDestFile] = useState<File | null>(null);
  const [destPreview, setDestPreview] = useState<string | null>(null);
  const [isDestVideo, setIsDestVideo] = useState(false);
  const [selectedActivities, setSelectedActivities] = useState<string[]>([]); // plain string[] matching DB values

  // Gallery Manager State
  const [galleryDest, setGalleryDest] = useState<Destination | null>(null);
  const [galleryItems, setGalleryItems] = useState<MediaItem[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [galleryUploading, setGalleryUploading] = useState(false);
  const [galleryFile, setGalleryFile] = useState<File | null>(null);
  const [galleryTitle, setGalleryTitle] = useState('');
  const [galleryDesc, setGalleryDesc] = useState('');
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);

  // Edit Mode States
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    nameAr: '',
    nameEn: '',
    bioAr: '',
    bioEn: '',
    tourismLicense: '',
    idNumber: '',
    languagesAr: [] as OptionType[],
    languagesEn: [] as OptionType[],
    coverageAreaAr: [] as OptionType[],
    coverageAreaEn: [] as OptionType[],
    specializationsAr: [] as OptionType[],
    specializationsEn: [] as OptionType[],
  });
  const [profilePhotoObj, setProfilePhotoObj] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [licensePdfObj, setLicensePdfObj] = useState<File | null>(null);

  useEffect(() => {
    fetchProfile();
    fetchDestinations();
  }, []);

  const fetchDestinations = async () => {
    setDestLoading(true);
    try {
      const data = await destinationApi.getMyDestinations();
      setDestinations(data);
    } catch (err: any) {
      console.error('Failed to fetch destinations:', err);
    } finally {
      setDestLoading(false);
    }
  };

  const fetchProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem('token');
      if (!token) { window.location.href = '/login'; return; }

      const data = await guideApi.getMyProfile();
      setProfile(data);

      // ✅ DEFINITIVE FIX: use a dedicated call that explicitly includes the
      // Bearer token and returns boolean | null (null = field absent).
      // We only update the UI if the API actually returned a defined value —
      // this prevents a false reset to "Busy" when the field is missing.
      const availabilityFromApi = await guideApi.getMyAvailability();
      if (availabilityFromApi !== null) {
        setGuideStatus(availabilityFromApi ? 'Available' : 'Busy');
      }
      // If null → keep the current guideStatus unchanged (no visual flicker).
      
      // Sync form data
      setFormData({
        nameAr: data.nameAr || '',
        nameEn: data.nameEn || '',
        bioAr: data.bioAr || '',
        bioEn: data.bioEn || '',
        tourismLicense: data.tourismlicense || '',
        idNumber: data.idNumber || '',
        languagesAr: toOptions(data.languagesAr),
        languagesEn: toOptions(data.languagesEn),
        coverageAreaAr: toOptions(data.coverageAreaAr),
        coverageAreaEn: toOptions(data.coverageAreaEn),
        specializationsAr: toOptions(data.specializationsAr),
        specializationsEn: toOptions(data.specializationsEn),
      });
    } catch (err: any) {
      console.error('Profile fetch error:', err);
      const msg = err.response?.data?.message || err.message || 'حدث خطأ في تحميل البيانات';
      setError(msg);
    } finally { setLoading(false); }
  };

  // ── Segmented status handler ──────────────────────────────────────────────
  const handleSetStatus = async (newStatus: 'Available' | 'Busy') => {
    if (newStatus === guideStatus || toggling) return; // already active — no-op
    try {
      setToggling(true);
      await guideApi.updateStatus(newStatus === 'Available');
      setGuideStatus(newStatus);
    } catch {
      window.alert('فشل تحديث الحالة، يرجى المحاولة مرة أخرى');
    } finally {
      setToggling(false);
    }
  };

  const handleSaveProfile = async () => {
    const checkLength = (arr: OptionType[]) => arr.map(a => a.value).join(',').length;
    if (checkLength(formData.languagesAr) > 300 || checkLength(formData.languagesEn) > 300) {
      window.alert('إجمالي طول اللغات المختارة يجب ألا يتجاوز 300 حرف');
      return;
    }
    if (checkLength(formData.coverageAreaAr) > 300 || checkLength(formData.coverageAreaEn) > 300) {
      window.alert('إجمالي طول مناطق التغطية يجب ألا يتجاوز 300 حرف');
      return;
    }
    if (checkLength(formData.specializationsAr) > 300 || checkLength(formData.specializationsEn) > 300) {
      window.alert('إجمالي طول التخصصات يجب ألا يتجاوز 300 حرف');
      return;
    }
    if (formData.nameAr.length > 50 || formData.nameEn.length > 50) {
      window.alert('الاسم يجب ألا يتجاوز 50 حرفاً');
      return;
    }
    if (formData.tourismLicense.length > 50) {
      window.alert('رخصة السياحة يجب ألا تتجاوز 50 حرفاً');
      return;
    }

    try {
      setSaving(true);
      const fd = new FormData();
      fd.append('NameAr', formData.nameAr);
      fd.append('NameEn', formData.nameEn);
      fd.append('BioAr', formData.bioAr);
      fd.append('BioEn', formData.bioEn);
      fd.append('Tourismlicense', formData.tourismLicense);
      fd.append('IDnumber', formData.idNumber);

      formData.languagesAr.forEach((o, i) => fd.append(`LanguagesAr[${i}]`, o.value));
      formData.languagesEn.forEach((o, i) => fd.append(`LanguagesEn[${i}]`, o.value));
      formData.coverageAreaAr.forEach((o, i) => fd.append(`CoverageAreaAr[${i}]`, o.value));
      formData.coverageAreaEn.forEach((o, i) => fd.append(`CoverageAreaEn[${i}]`, o.value));
      formData.specializationsAr.forEach((o, i) => fd.append(`SpecializationsAr[${i}]`, o.value));
      formData.specializationsEn.forEach((o, i) => fd.append(`SpecializationsEn[${i}]`, o.value));

      if (profilePhotoObj) fd.append('ProfilePhoto', profilePhotoObj);
      if (licensePdfObj) fd.append('TourismlicensePDF', licensePdfObj);

      await guideApi.updateMyProfile(fd);
      setIsEditing(false);
      await fetchProfile();
    } catch (err: any) {
      window.alert('فشل تحديث البيانات');
    } finally { setSaving(false); }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setProfilePhotoObj(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleOpenDestModal = (dest?: Destination) => {
    if (dest) {
      setEditingDest(dest);
      setDestFormData({
        titleAr: dest.titleAr, titleEn: dest.titleEn,
        locationAr: dest.locationAr, locationEn: dest.locationEn,
        descriptionAr: dest.descriptionAr, descriptionEn: dest.descriptionEn,
        price: dest.price
      });
      const isVideo = dest.mainPhoto?.toLowerCase().match(/\.(mp4|webm|ogg|mov)$/) || !!dest.mainVideo;
      setDestPreview(dest.mainPhoto || dest.mainVideo || null);
      setIsDestVideo(!!isVideo);
    } else {
      setEditingDest(null);
      setDestFormData({
        titleAr: '', titleEn: '', locationAr: '', locationEn: '', descriptionAr: '', descriptionEn: '', price: 0
      });
      setDestPreview(null);
      setIsDestVideo(false);
    }
    setDestFile(null);
    setIsDestModalOpen(true);
    setSelectedActivities(dest?.activities ?? []);
  };

  const handleOpenGallery = async (dest: Destination) => {
    setGalleryDest(dest);
    setIsGalleryOpen(true);
    setGalleryItems([]);
    setGalleryFile(null);
    setGalleryTitle('');
    setGalleryDesc('');
    try {
      setGalleryLoading(true);
      const items = await destinationApi.getMedia(dest.id);
      setGalleryItems(Array.isArray(items) ? items : []);
    } catch { setGalleryItems([]); }
    finally { setGalleryLoading(false); }
  };

  const handleUploadGalleryMedia = async () => {
    if (!galleryDest || !galleryFile) return;
    try {
      setGalleryUploading(true);
      // uploadMedia auto-selects 'Images' or 'Videos' FormData key based on file MIME type
      await destinationApi.uploadMedia(galleryDest.id, galleryFile, galleryTitle, galleryDesc);
      setGalleryFile(null); setGalleryTitle(''); setGalleryDesc('');
      const items = await destinationApi.getMedia(galleryDest.id);
      setGalleryItems(Array.isArray(items) ? items : []);
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        (typeof err?.response?.data === 'string' ? err.response.data : null) ||
        err?.message ||
        'فشل رفع الملف';
      window.alert(`خطأ في الرفع: ${msg}`);
    } finally { setGalleryUploading(false); }
  };

  const handleDeleteGalleryMedia = async (mediaId: number) => {
    if (!galleryDest || !window.confirm('حذف هذا الملف من المعرض؟')) return;
    try {
      await destinationApi.deleteMedia(galleryDest.id, mediaId);
      setGalleryItems(prev => prev.filter(m => m.id !== mediaId));
    } catch { window.alert('فشل الحذف'); }
  };

  const handleSaveDestination = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if ((destFormData.titleAr?.length || 0) > 50 || (destFormData.titleEn?.length || 0) > 50) {
        window.alert('العنوان (عربي أو إنجليزي) يجب ألا يتجاوز 50 حرفاً');
        return;
      }
      if ((destFormData.locationAr?.length || 0) > 50 || (destFormData.locationEn?.length || 0) > 50) {
        window.alert('الموقع (عربي أو إنجليزي) يجب ألا يتجاوز 50 حرفاً');
        return;
      }

      setDestSubmitting(true);
      if (editingDest) {
        // Build update FormData and append activities
        const updateFd = new FormData();
        if (destFormData.titleAr)      updateFd.append('TitleAr',       destFormData.titleAr);
        if (destFormData.titleEn)      updateFd.append('TitleEn',       destFormData.titleEn);
        if (destFormData.locationAr)   updateFd.append('LocationAr',    destFormData.locationAr);
        if (destFormData.locationEn)   updateFd.append('LocationEn',    destFormData.locationEn);
        if (destFormData.descriptionAr) updateFd.append('DescriptionAr', destFormData.descriptionAr);
        if (destFormData.descriptionEn) updateFd.append('DescriptionEn', destFormData.descriptionEn);
        if (destFormData.price !== undefined) updateFd.append('Price', destFormData.price.toString());
        if (destFile) updateFd.append('PhotoFile', destFile);
        selectedActivities.forEach(activity => updateFd.append('Activities', activity));
        await destinationApi.updateRaw(editingDest.id, updateFd);
        window.alert('تم تحديث العرض بنجاح');
      } else {
        if (!destFile) { window.alert('يجب اختيار ملف (صورة أو فيديو) للعرض'); return; }
        // Build create FormData and append activities
        const createFd = new FormData();
        if (destFormData.titleAr)      createFd.append('TitleAr',       destFormData.titleAr);
        if (destFormData.titleEn)      createFd.append('TitleEn',       destFormData.titleEn);
        if (destFormData.locationAr)   createFd.append('LocationAr',    destFormData.locationAr);
        if (destFormData.locationEn)   createFd.append('LocationEn',    destFormData.locationEn);
        if (destFormData.descriptionAr) createFd.append('DescriptionAr', destFormData.descriptionAr);
        if (destFormData.descriptionEn) createFd.append('DescriptionEn', destFormData.descriptionEn);
        if (destFormData.price !== undefined) createFd.append('Price', destFormData.price.toString());
        createFd.append('PhotoFile', destFile);
        // ✅ Exact backend format: repeated key per activity (ASP.NET Core binds as string[])
        selectedActivities.forEach(activity => createFd.append('Activities', activity));
        await destinationApi.createRaw(createFd);
        window.alert('تم إضافة العرض بنجاح');
      }
      setIsDestModalOpen(false);
      fetchDestinations();
      setActiveTab('destinations');
    } catch (err: any) {
      console.error('Save Destination Error:', err.response?.data || err.message);
      const serverError = err.response?.data;
      let errorMsg = 'فشل حفظ البيانات';
      
      if (serverError && typeof serverError === 'object') {
        // Handle .NET validation errors (400 Bad Request)
        if (serverError.errors) {
          errorMsg = Object.entries(serverError.errors)
            .map(([field, msgs]: any) => `${field}: ${msgs.join(', ')}`)
            .join('\n');
        } else if (serverError.message) {
          errorMsg = serverError.message;
        }
      }
      
      window.alert(errorMsg);
    } finally {
      setDestSubmitting(false);
    }
  };

  const handleDeleteDest = async (id: number) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا العرض؟')) return;
    try {
      await destinationApi.delete(id);
      fetchDestinations();
    } catch (err) {
      window.alert('فشل الحذف');
    }
  };

  if (loading) return <div className="flex items-center justify-center py-32"><Loader2 className="w-10 h-10 animate-spin text-[var(--nature-green)]" /></div>;
  if (error || !profile) return <div className="text-center py-32"><p className="text-red-500 text-lg">{error || 'لا توجد بيانات'}</p></div>;

  return (
    <div dir="rtl" className="pb-10 max-w-7xl mx-auto px-4">
      {/* Content Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex gap-2">
          {activeTab === 'profile' && (isEditing ? (
            <>
              <button
                onClick={() => { setIsEditing(false); setPhotoPreview(null); }}
                className="flex items-center gap-2 px-5 py-2 bg-gray-100 rounded-xl font-bold text-gray-500 hover:bg-gray-200 transition-all text-sm"
              >
                <X className="w-4 h-4" /> إلغاء
              </button>
              <button
                onClick={handleSaveProfile}
                disabled={saving}
                className="flex items-center gap-2 px-5 py-2 bg-[var(--nature-green)] text-white rounded-xl font-bold shadow-lg hover:scale-105 active:scale-95 transition-all text-sm disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} حفظ
              </button>
            </>
          ) : (
            <button
              onClick={() => setIsEditing(true)}
              className="flex items-center gap-2 px-5 py-2 bg-white border border-gray-200 rounded-xl font-bold text-gray-700 shadow-sm hover:bg-gray-50 transition-all text-sm"
            >
              <Edit2 className="w-4 h-4" /> تعديل البيانات
            </button>
          ))}
          {activeTab === 'destinations' && (
            <button
              onClick={() => handleOpenDestModal()}
              className="flex items-center gap-2 px-5 py-2 bg-[var(--nature-green)] text-white rounded-xl font-bold shadow-lg hover:scale-105 transition-all text-sm"
            >
              <Plus className="w-4 h-4" /> إضافة عرض جديد
            </button>
          )}
        </div>
        <div>
          <h2 className="text-xl font-black text-gray-800" style={{ fontFamily: 'var(--font-sans)' }}>
            {activeTab === 'profile' ? 'الملف الشخصي' : activeTab === 'messages' ? 'رسائل السياح' : 'عروضي السياحية'}
          </h2>
        </div>
      </div>

      <div>
      {activeTab === 'messages' ? (
        <GuideChatSection />
      ) : activeTab === 'profile' ? (
        <div>

      {/* Main Card */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-8 mb-6">
        <div className="flex flex-col md:flex-row items-center gap-8">
          {/* Avatar / Photo Upload */}
          <div className="relative shrink-0">
            <div className="w-32 h-32 rounded-3xl overflow-hidden border-4 border-gray-50 shadow-xl group relative">
              {photoPreview ? (
                <img src={photoPreview} alt="" className="w-full h-full object-cover" />
              ) : profile.profilePhoto ? (
                <img src={getFullImageUrl(profile.profilePhoto)} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-green-50 flex items-center justify-center">
                  <User className="w-14 h-14 text-green-600" />
                </div>
              )}
              
              {isEditing && (
                <label className="absolute inset-0 bg-black/40 flex items-center justify-center cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity">
                  <Camera className="w-8 h-8 text-white" />
                  <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
                </label>
              )}
            </div>
            {!isEditing && (
              <div className={`absolute -bottom-2 -right-2 w-8 h-8 rounded-full border-4 border-white shadow-md ${
                guideStatus === 'Available' ? 'bg-green-500' : 'bg-gray-400'
              }`} />
            )}
          </div>

          {/* Names */}
          <div className="text-center md:text-start flex-1 w-full">
            {!isEditing ? (
              <>
                <h2 className="text-3xl font-bold text-gray-900 leading-tight">{profile.nameAr || '—'}</h2>
                {profile.nameEn && <p className="text-xl text-gray-400 font-medium">{profile.nameEn}</p>}
              </>
            ) : (
              <div className="space-y-3">
                <input 
                  className="w-full text-2xl font-bold border-b border-gray-200 focus:border-[var(--nature-green)] outline-none py-1"
                  placeholder="الاسم بالعربي"
                  value={formData.nameAr}
                  onChange={e => setFormData({...formData, nameAr: e.target.value})}
                  maxLength={50}
                />
                {formData.nameAr.length >= 50 && <span className="text-red-500 text-xs mt-1 block">الحد الأقصى 50 حرف</span>}
                <input 
                  className="w-full text-lg text-gray-400 border-b border-gray-200 focus:border-[var(--nature-green)] outline-none py-1"
                  placeholder="Name in English"
                  value={formData.nameEn}
                  onChange={e => setFormData({...formData, nameEn: e.target.value})}
                  maxLength={50}
                />
                {formData.nameEn.length >= 50 && <span className="text-red-500 text-xs mt-1 block">Maximum 50 characters</span>}
              </div>
            )}
            
            {!isEditing && (
              <div className="flex flex-wrap justify-center md:justify-start gap-3 mt-4">
                <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold bg-green-50 text-green-700 border border-green-100">
                  <BadgeCheck className="w-3.5 h-3.5" /> مرشد معتمد
                </span>
                {profile.userPhone && (
                  <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold bg-gray-50 text-gray-600 border border-gray-100">
                    <Phone className="w-3.5 h-3.5" /> {profile.userPhone}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Status & License */}
          <div className="flex flex-col gap-3 shrink-0 w-full md:w-64">
            <div className="bg-amber-50 border border-amber-100 rounded-2xl px-6 py-4 text-center">
              <p className="text-xs text-amber-600 mb-1 font-bold">رخصة السياحة</p>
              {isEditing ? (
                <>
                  <input 
                    className="w-full bg-transparent text-xl font-black text-amber-700 text-center outline-none border-b border-amber-200"
                    value={formData.tourismLicense}
                    onChange={e => setFormData({...formData, tourismLicense: e.target.value})}
                    maxLength={50}
                  />
                  {formData.tourismLicense.length >= 50 && <span className="text-red-500 text-xs mt-1 block">الحد الأقصى 50 حرف</span>}
                  

                </>
              ) : (
                <p className="text-2xl font-black text-amber-700 leading-none">{profile.tourismlicense || '—'}</p>
              )}
            </div>
            
            {!isEditing && (
              <div className="flex gap-1.5 p-1 bg-slate-100 rounded-xl">

                {/* ── متاح ── */}
                <button
                  onClick={() => handleSetStatus('Available')}
                  disabled={toggling}
                  title="تغيير الحالة إلى متاح"
                  className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-sm font-bold transition-all duration-200 ${
                    guideStatus === 'Available'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200'
                  } disabled:opacity-60 disabled:cursor-not-allowed`}
                >
                  {toggling && guideStatus !== 'Available' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <span className="text-[13px] leading-none">🟢</span>
                  )}
                  <span>متاح الآن</span>
                </button>

                {/* ── مشغول ── */}
                <button
                  onClick={() => handleSetStatus('Busy')}
                  disabled={toggling}
                  title="تغيير الحالة إلى مشغول"
                  className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-sm font-bold transition-all duration-200 ${
                    guideStatus === 'Busy'
                      ? 'bg-slate-600 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200'
                  } disabled:opacity-60 disabled:cursor-not-allowed`}
                >
                  {toggling && guideStatus !== 'Busy' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <span className="text-[13px] leading-none">🔴</span>
                  )}
                  <span>مشغول</span>
                </button>

              </div>
            )}
          </div>
        </div>
      </div>

      {/* Profile Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Bio Sections */}
        <InfoCard icon={FileText} label="النبذة بالعربي" onEdit={!isEditing ? () => setIsEditing(true) : undefined}>
          {isEditing ? (
            <textarea 
              className="w-full bg-white border border-gray-200 rounded-xl p-3 text-sm min-h-[100px] outline-none focus:ring-2 focus:ring-[var(--nature-green)]/20"
              value={formData.bioAr}
              onChange={e => setFormData({...formData, bioAr: e.target.value})}
            />
          ) : (
            <p className="text-gray-700 leading-relaxed text-sm">{profile.bioAr || '—'}</p>
          )}
        </InfoCard>

        <InfoCard icon={FileText} label="النبذة بالإنجليزي" onEdit={!isEditing ? () => setIsEditing(true) : undefined}>
          {isEditing ? (
            <textarea 
              className="w-full bg-white border border-gray-200 rounded-xl p-3 text-sm min-h-[100px] outline-none focus:ring-2 focus:ring-[var(--nature-green)]/20"
              value={formData.bioEn}
              onChange={e => setFormData({...formData, bioEn: e.target.value})}
            />
          ) : (
            <p className="text-gray-700 leading-relaxed text-sm">{profile.bioEn || '—'}</p>
          )}
        </InfoCard>

        {/* Coverage Areas */}
        <InfoCard icon={MapPin} label="مناطق التغطية (عربي)" onEdit={!isEditing ? () => setIsEditing(true) : undefined}>
          {isEditing ? (
            <Select isMulti options={coverageOptionsAr} value={formData.coverageAreaAr}
              onChange={(val) => setFormData({...formData, coverageAreaAr: [...val]})}
              styles={selectStyles} placeholder="اختر المناطق..." noOptionsMessage={() => "لا توجد خيارات"} />
          ) : (
            <TagList items={profile.coverageAreaAr} color="blue" />
          )}
        </InfoCard>

        <InfoCard icon={MapPin} label="مناطق التغطية (إنجليزي)" onEdit={!isEditing ? () => setIsEditing(true) : undefined}>
          {isEditing ? (
            <Select isMulti options={coverageOptionsEn} value={formData.coverageAreaEn}
              onChange={(val) => setFormData({...formData, coverageAreaEn: [...val]})}
              styles={selectStyles} placeholder="Select areas..." />
          ) : (
            <TagList items={profile.coverageAreaEn} color="blue" />
          )}
        </InfoCard>

        {/* Languages */}
        <InfoCard icon={Globe} label="اللغات (عربي)" onEdit={!isEditing ? () => setIsEditing(true) : undefined}>
          {isEditing ? (
            <Select isMulti options={languageOptionsAr} value={formData.languagesAr}
              onChange={(val) => setFormData({...formData, languagesAr: [...val]})}
              styles={selectStyles} placeholder="اختر اللغات..." />
          ) : (
            <TagList items={profile.languagesAr} color="green" />
          )}
        </InfoCard>

        <InfoCard icon={Globe} label="اللغات (إنجليزي)" onEdit={!isEditing ? () => setIsEditing(true) : undefined}>
          {isEditing ? (
            <Select isMulti options={languageOptionsEn} value={formData.languagesEn}
              onChange={(val) => setFormData({...formData, languagesEn: [...val]})}
              styles={selectStyles} placeholder="Select languages..." />
          ) : (
            <TagList items={profile.languagesEn} color="blue" />
          )}
        </InfoCard>

        {/* Specializations */}
        <InfoCard icon={Award} label="التخصصات (عربي)" onEdit={!isEditing ? () => setIsEditing(true) : undefined}>
          {isEditing ? (
            <Select isMulti options={specOptionsAr} value={formData.specializationsAr}
              onChange={(val) => setFormData({...formData, specializationsAr: [...val]})}
              styles={selectStyles} placeholder="اختر التخصصات..." />
          ) : (
            <TagList items={profile.specializationsAr} color="purple" />
          )}
        </InfoCard>

        <InfoCard icon={Award} label="التخصصات (إنجليزي)" onEdit={!isEditing ? () => setIsEditing(true) : undefined}>
          {isEditing ? (
            <Select isMulti options={specOptionsEn} value={formData.specializationsEn}
              onChange={(val) => setFormData({...formData, specializationsEn: [...val]})}
              styles={selectStyles} placeholder="Select specializations..." />
          ) : (
            <TagList items={profile.specializationsEn} color="purple" />
          )}
        </InfoCard>

      </div>

      {/* Subscription Footer (Non-editable) */}
      {!isEditing && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6">
          <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-5 border border-green-100 flex items-center justify-between">
            <div>
              <p className="text-green-600 text-xs font-bold mb-1 flex items-center gap-1"><Calendar className="w-3 h-3" />بداية الاشتراك</p>
              <p className="text-green-900 font-bold text-lg">{fmtDate(profile.startSubscription)}</p>
            </div>
            <div className="p-3 bg-white/50 rounded-xl"><BadgeCheck className="w-6 h-6 text-green-600" /></div>
          </div>
          <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-5 border border-green-100 flex items-center justify-between">
            <div>
              <p className="text-green-600 text-xs font-bold mb-1 flex items-center gap-1"><Calendar className="w-3 h-3" />انتهاء الاشتراك</p>
              <p className="text-green-900 font-bold text-lg">{fmtDate(profile.subscriptionExpiry)}</p>
            </div>
            <div className="p-3 bg-white/50 rounded-xl"><Calendar className="w-6 h-6 text-green-600" /></div>
          </div>
        </div>
      )}

      {/* Tour Photos (Read-only for now) */}
      {!isEditing && profile.photos && profile.photos.length > 0 && (
        <div className="mt-8">
          <InfoCard icon={Camera} label="صور الجولات">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-2">
              {profile.photos.map((photo: string, i: number) => (
                <div key={i} className="aspect-square overflow-hidden rounded-2xl border border-gray-100 shadow-sm bg-black">
                  {photo.toLowerCase().match(/\.(mp4|webm|ogg|mov)$/) ? (
                    <video src={getFullImageUrl(photo)} className="w-full h-full object-cover hover:scale-110 transition-transform duration-500" muted onMouseOver={e => e.currentTarget.play()} onMouseOut={e => e.currentTarget.pause()} />
                  ) : (
                    <img src={getFullImageUrl(photo)} alt="" className="w-full h-full object-cover hover:scale-110 transition-transform duration-500" />
                  )}
                </div>
              ))}
            </div>
          </InfoCard>
        </div>
      )}
      </div>
      ) : (
        <div className="space-y-6">
          {destLoading ? (
            <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-[var(--nature-green)]" /></div>
          ) : destinations.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-gray-100">
              <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <Map className="w-10 h-10 text-[var(--nature-green)]" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">لا توجد عروض حالياً</h3>
              <p className="text-gray-500 mb-6">ابدأ بإضافة أول عرض سياحي لك لجذب السائحين</p>
              <button 
                onClick={() => handleOpenDestModal()}
                className="px-8 py-3 bg-[var(--nature-green)] text-white rounded-2xl font-bold hover:scale-105 transition-all"
              >
                إضافة عرضي الأول
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {destinations.map(dest => (
                  <div key={dest.id} className="bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-sm group hover:shadow-xl transition-all">
                  <div className="h-48 relative bg-black">
                    {dest.mainPhoto?.toLowerCase().match(/\.(mp4|webm|ogg|mov)$/) ? (
                      <video src={getFullImageUrl(dest.mainPhoto)} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" muted onMouseOver={e => e.currentTarget.play()} onMouseOut={e => e.currentTarget.pause()} />
                    ) : (
                      <img src={getFullImageUrl(dest.mainPhoto)} alt={dest.titleAr} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                    )}
                    <div className="absolute top-4 left-4 flex gap-2">
                      <button onClick={() => handleOpenDestModal(dest)} className="p-2 bg-white/90 backdrop-blur-sm rounded-xl text-blue-600 hover:bg-white shadow-sm transition-all"><Edit2 className="w-4 h-4" /></button>
                      <button onClick={() => handleDeleteDest(dest.id)} className="p-2 bg-white/90 backdrop-blur-sm rounded-xl text-red-600 hover:bg-white shadow-sm transition-all"><Trash2 className="w-4 h-4" /></button>
                    </div>
                    <div className="absolute bottom-4 right-4 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-xl text-white font-bold text-sm">
                      {dest.price} ر.س
                    </div>
                  </div>
                  <div className="p-5">
                    <div className="flex items-center gap-2 text-[var(--nature-green)] mb-1">
                      <MapPin className="w-3.5 h-3.5" />
                      <span className="text-xs font-bold">{dest.locationAr}</span>
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 mb-2">{dest.titleAr}</h3>
                    {/* Activities pills */}
                    {dest.activities && dest.activities.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-3">
                        {dest.activities.map((act, i) => (
                          <span key={i} className="px-2 py-0.5 rounded-full bg-[#d4b26f]/10 text-[#d4b26f] text-[10px] font-bold border border-[#d4b26f]/20">{act}</span>
                        ))}
                      </div>
                    )}
                    <p className="text-gray-500 text-sm line-clamp-2 leading-relaxed mb-4">{dest.descriptionAr}</p>
                    {/* Gallery Manager Button */}
                    <button
                      onClick={() => handleOpenGallery(dest)}
                      className="w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-[#d4b26f]/40 text-[#d4b26f] text-sm font-semibold hover:bg-[#d4b26f]/5 transition-colors"
                    >
                      <Images className="w-4 h-4" />
                      إدارة معرض الصور والوسائط
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      </div>{/* end tab content wrapper */}

      {/* Destination Modal */}
      {isDestModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-[2.5rem] w-full max-w-4xl my-8 overflow-hidden shadow-2xl flex flex-col">
            <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h2 className="text-2xl font-black text-gray-900 font-serif">{editingDest ? 'تعديل العرض' : 'إضافة عرض جديد'}</h2>
              <button onClick={() => setIsDestModalOpen(false)} className="p-2 hover:bg-gray-200 rounded-full transition-all"><X className="w-6 h-6 text-gray-400" /></button>
            </div>
            
            <form onSubmit={handleSaveDestination} className="p-8 overflow-y-auto max-h-[70vh]">
              <div className="flex flex-col gap-6">
                {/* Combined Media Upload at the top */}
                <div className="space-y-4 bg-green-50/50 p-6 rounded-3xl border border-green-100">
                  <label className="text-sm font-bold text-[var(--nature-green)] block">ارفع صورة أو فيديو للواجهة الرئيسية (متاح عنصر واحد فقط)</label>
                  <div className="flex flex-wrap items-center gap-6">
                    <label className="shrink-0 w-32 h-32 rounded-3xl border-2 border-dashed border-green-200 bg-white flex flex-col items-center justify-center cursor-pointer hover:bg-green-50 transition-all text-green-600">
                      <Camera className="w-8 h-8 mb-1" />
                      <span className="text-[10px] font-bold text-center px-2">ارفع صورة أو فيديو</span>
                      <input type="file" className="hidden" accept="image/*,video/*" onChange={e => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setDestFile(file);
                          setDestPreview(URL.createObjectURL(file));
                          setIsDestVideo(file.type.startsWith('video/'));
                          setDestFormData(prev => ({ ...prev, mainPhoto: '', mainVideo: '' }));
                        }
                      }} />
                    </label>
                    
                    {destPreview && (
                      <div className="relative group w-32 h-32 rounded-3xl overflow-hidden border-4 border-white shadow-lg bg-black">
                        {isDestVideo ? (
                          <video src={destPreview.startsWith('blob') ? destPreview : getFullImageUrl(destPreview)} className="w-full h-full object-cover" controls />
                        ) : (
                          <img src={destPreview.startsWith('blob') ? destPreview : getFullImageUrl(destPreview)} alt="" className="w-full h-full object-cover" />
                        )}
                        <button type="button" onClick={() => { setDestFile(null); setDestPreview(null); setIsDestVideo(false); }} className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white"><Trash2 className="w-6 h-6" /></button>
                      </div>
                    )}
                  </div>
                </div>

                {/* 🎯 NEW POSITION: Trip Activities right below the image dropzone */}
                <div className="bg-gray-50/50 p-4 rounded-xl border border-gray-100 text-right">
                  <h3 className="text-sm font-semibold text-gray-700 mb-2">
                    أنشطة الرحلة المتوفرة — <span className="text-xs text-gray-400 font-normal">اختر كل ما ينطبق</span>
                  </h3>
                  <div className="flex flex-wrap gap-2 justify-start">
                    {ACTIVITY_OPTIONS.map(opt => {
                      const selected = selectedActivities.includes(opt.value);
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            setSelectedActivities(prev =>
                              selected
                                ? prev.filter(a => a !== opt.value)
                                : [...prev, opt.value]
                            )
                          }
                          className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-all select-none ${
                            selected
                              ? 'bg-[#C5A25D] border-[#C5A25D] text-white shadow-sm'
                              : 'bg-white border-gray-200 text-gray-600 hover:border-[#C5A25D] hover:text-[#C5A25D]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">اسم الواجهة بالعربية</label>
                    <input required className={`w-full px-5 py-3 rounded-2xl border focus:ring-2 focus:ring-[var(--nature-green)] outline-none transition-all ${(destFormData.titleAr?.length || 0) > 50 ? 'border-red-500' : 'border-gray-200'}`} 
                      value={destFormData.titleAr} onChange={e => setDestFormData({...destFormData, titleAr: e.target.value})} />
                    {(destFormData.titleAr?.length || 0) > 50 && (
                      <p className="text-red-500 text-xs mt-1 font-bold flex items-center gap-1">
                        <ShieldAlert className="w-4 h-4" /> العنوان يجب ألا يتجاوز 50 حرفاً
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">Destination Name in English</label>
                    <input required className={`w-full px-5 py-3 rounded-2xl border focus:ring-2 focus:ring-[var(--nature-green)] outline-none transition-all text-left ${(destFormData.titleEn?.length || 0) > 50 ? 'border-red-500' : 'border-gray-200'}`} dir="ltr"
                      value={destFormData.titleEn} onChange={e => setDestFormData({...destFormData, titleEn: e.target.value})} />
                    {(destFormData.titleEn?.length || 0) > 50 && (
                      <p className="text-red-500 text-xs mt-1 font-bold flex items-center gap-1 flex-row-reverse" dir="ltr">
                        <ShieldAlert className="w-4 h-4" /> Title cannot exceed 50 characters
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">الموقع بالعربية</label>
                    <select
                      required
                      className="w-full px-5 py-3 rounded-2xl border border-gray-200 focus:ring-2 focus:ring-[var(--nature-green)] outline-none transition-all bg-white"
                      value={destFormData.locationAr || ''}
                      onChange={e => {
                        const selectedAr = e.target.value;
                        const matchingLoc = locationsList.find(loc => loc.ar === selectedAr);
                        setDestFormData({
                          ...destFormData, 
                          locationAr: selectedAr,
                          locationEn: matchingLoc ? matchingLoc.en : destFormData.locationEn
                        });
                      }}
                    >
                      <option value="" disabled>اختر المدينة أو المصيف...</option>
                      {locationsList.map((loc) => (
                        <option key={loc.ar} value={loc.ar}>{loc.ar}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">Location in English</label>
                    <input 
                      required 
                      disabled
                      className="w-full px-5 py-3 rounded-2xl border border-gray-200 bg-gray-50 text-gray-500 cursor-not-allowed outline-none transition-all text-left" 
                      dir="ltr"
                      value={destFormData.locationEn || ''} 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">السعر (ر.س)</label>
                    <input required type="number" className="w-full px-5 py-3 rounded-2xl border border-gray-200 focus:ring-2 focus:ring-[var(--nature-green)] outline-none"
                      value={destFormData.price} onChange={e => setDestFormData({...destFormData, price: Number(e.target.value)})} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">الوصف بالعربية</label>
                    <textarea required className="w-full px-5 py-3 rounded-2xl border border-gray-200 focus:ring-2 focus:ring-[var(--nature-green)] outline-none min-h-[120px]"
                      value={destFormData.descriptionAr} onChange={e => setDestFormData({...destFormData, descriptionAr: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">Description in English</label>
                    <textarea required className="w-full px-5 py-3 rounded-2xl border border-gray-200 focus:ring-2 focus:ring-[var(--nature-green)] outline-none min-h-[120px]" dir="ltr"
                      value={destFormData.descriptionEn} onChange={e => setDestFormData({...destFormData, descriptionEn: e.target.value})} />
                  </div>
                </div>
              </div>

              {/* 🎯 UNIFIED SUBMIT ACTION BUTTON AT THE BOTTOM */}
              <div className="flex justify-center pt-8">
                <button 
                  type="submit" 
                  disabled={destSubmitting}
                  className="w-full md:w-2/3 bg-[#C5A25D] hover:bg-[#b08e4f] text-white font-semibold py-4 px-6 rounded-xl transition-all duration-300 shadow-md flex items-center justify-center gap-2 disabled:opacity-70"
                >
                  {destSubmitting && <Loader2 className="w-5 h-5 animate-spin" />}
                  {editingDest ? 'تحديث العرض' : 'حفظ العرض'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Gallery Manager Modal ── */}
      {isGalleryOpen && galleryDest && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-3xl my-8 overflow-hidden shadow-2xl">
            {/* Header */}
            <div className="px-7 pt-7 pb-5 border-b border-gray-100 flex items-center justify-between bg-slate-50">
              <div>
                <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                  <Images className="w-5 h-5 text-[#d4b26f]" />
                  إدارة معرض الوسائط
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">{galleryDest.titleAr}</p>
              </div>
              <button onClick={() => setIsGalleryOpen(false)} className="w-8 h-8 rounded-full hover:bg-gray-200 flex items-center justify-center text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Upload Dropzone */}
            <div className="px-7 py-6 border-b border-gray-100 bg-white">
              <label className="block w-full border-2 border-dashed border-[#d4b26f]/40 rounded-2xl p-6 text-center cursor-pointer hover:bg-[#d4b26f]/5 transition-colors">
                <UploadCloud className="w-8 h-8 text-[#d4b26f] mx-auto mb-2" />
                {galleryFile ? (
                  <div className="space-y-1.5">
                    <p className="text-sm font-semibold text-slate-700 truncate max-w-xs mx-auto">{galleryFile.name}</p>
                    <span className={`inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-xs font-bold ${
                      galleryFile.type.startsWith('video/')
                        ? 'bg-purple-100 text-purple-700'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}>
                      {galleryFile.type.startsWith('video/') ? 'فيديو — Videos' : 'صورة — Images'}
                    </span>
                  </div>
                ) : (
                  <p className="text-sm font-semibold text-slate-600">اسحب صورة أو فيديو هنا</p>
                )}
                <p className="text-xs text-slate-400 mt-2">يدعم JPG, PNG, MP4, MOV</p>
                <input type="file" accept="image/*,video/*" className="hidden"
                  onChange={e => setGalleryFile(e.target.files?.[0] ?? null)} />
              </label>

              {galleryFile && (
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-500">العنوان</label>
                    <input value={galleryTitle} onChange={e => setGalleryTitle(e.target.value)} maxLength={50}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-[#d4b26f]"
                      placeholder="اختياري" />
                    {galleryTitle.length >= 50 && <span className="text-red-500 text-xs mt-1 block">الحد الأقصى 50 حرف</span>}
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-500">الوصف</label>
                    <input value={galleryDesc} onChange={e => setGalleryDesc(e.target.value)} maxLength={500}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-[#d4b26f]"
                      placeholder="اختياري" />
                    {galleryDesc.length >= 500 && <span className="text-red-500 text-xs mt-1 block">الحد الأقصى 500 حرف</span>}
                  </div>
                </div>
              )}

              <button
                onClick={handleUploadGalleryMedia}
                disabled={!galleryFile || galleryUploading}
                className="mt-4 w-full py-2.5 rounded-xl text-white text-sm font-semibold bg-gradient-to-r from-[#c5a45e] to-[#d4b26f] hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {galleryUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
                رفع وحفظ في المعرض
              </button>
            </div>

            {/* Gallery Grid */}
            <div className="px-7 py-6">
              {galleryLoading ? (
                <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-[#d4b26f]" /></div>
              ) : galleryItems.length === 0 ? (
                <p className="text-center text-slate-400 text-sm py-8">لا توجد وسائط في المعرض حتى الآن</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {galleryItems.map(item => (
                    <div key={item.id} className="group relative rounded-2xl overflow-hidden border border-gray-100 shadow-sm bg-black">
                      {item.mediaType === 1 ? (
                        <video src={getFullImageUrl(item.fileUrl)}
                          className="w-full aspect-video object-cover"
                          controls muted preload="metadata" />
                      ) : (
                        <img src={getFullImageUrl(item.fileUrl)} alt={item.title || ''}
                          className="w-full aspect-video object-cover" />
                      )}
                      {/* overlay */}
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-end p-2">
                        {item.title && <p className="text-white text-xs font-semibold truncate w-full text-center">{item.title}</p>}
                        <button
                          onClick={() => handleDeleteGalleryMedia(item.id)}
                          className="mt-1 p-1.5 bg-red-500 rounded-lg text-white"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-black/60 text-white">
                        {item.mediaType === 1 ? 'فيديو' : 'صورة'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
