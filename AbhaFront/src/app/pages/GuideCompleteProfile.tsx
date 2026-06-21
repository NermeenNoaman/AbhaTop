import { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { Globe, Loader2, AlertCircle, FileText, Award, Camera, ChevronLeft, ChevronRight, CheckCircle2, ShieldCheck, Lock } from 'lucide-react';
import { guideApi } from '../services/guideService';
import Select from 'react-select';
import type { MultiValue, StylesConfig } from 'react-select';

interface OptionType { value: string; label: string; }

// Predefined options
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
  { value: 'مكة المكرمة', label: 'مكة المكرمة' }, { value: 'المدينة المنورة', label: 'المدينة المنورة' },
  { value: 'العلا', label: 'العلا' }, { value: 'حائل', label: 'حائل' },
  { value: 'تبوك', label: 'تبوك' }, { value: 'الأحساء', label: 'الأحساء' },
  { value: 'الدرعية', label: 'الدرعية' }, { value: 'نجران', label: 'نجران' },
];
const coverageOptionsEn: OptionType[] = [
  { value: 'Abha', label: 'Abha' }, { value: 'Khamis Mushait', label: 'Khamis Mushait' },
  { value: 'Al-Namas', label: 'Al-Namas' }, { value: 'Tanomah', label: 'Tanomah' },
  { value: 'Al-Soudah', label: 'Al-Soudah' }, { value: 'Rijal Almaa', label: 'Rijal Almaa' },
  { value: 'Al-Majardah', label: 'Al-Majardah' }, { value: 'Balqarn', label: 'Balqarn' },
  { value: 'Jazan', label: 'Jazan' }, { value: 'Farasan', label: 'Farasan' },
  { value: 'Al-Baha', label: 'Al-Baha' }, { value: 'Taif', label: 'Taif' },
  { value: 'Makkah', label: 'Makkah' }, { value: 'Madinah', label: 'Madinah' },
  { value: 'AlUla', label: 'AlUla' }, { value: 'Hail', label: 'Hail' },
  { value: 'Tabuk', label: 'Tabuk' }, { value: 'Al-Ahsa', label: 'Al-Ahsa' },
  { value: 'Diriyah', label: 'Diriyah' }, { value: 'Najran', label: 'Najran' },
];

const popularSpecs = [
  { ar: 'تاريخ إسلامي', en: 'Islamic History' },
  { ar: 'آثار قديمة', en: 'Ancient Ruins' },
  { ar: 'غوص', en: 'Diving' },
  { ar: 'سفاري', en: 'Safari' },
  { ar: 'تخييم', en: 'Camping' },
  { ar: 'سياحة تاريخية', en: 'Historical Tourism' },
  { ar: 'مغامرات جبلية', en: 'Mountain Adventures' },
  { ar: 'تصوير', en: 'Photography' },
  { ar: 'طبيعة', en: 'Nature' },
];

const specOptionsAr: OptionType[] = popularSpecs.map(s => ({ value: s.ar, label: s.ar }));
const specOptionsEn: OptionType[] = popularSpecs.map(s => ({ value: s.en, label: s.en }));

export default function GuideCompleteProfile() {
  const { isRTL, language, setLanguage } = useLanguage();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);


  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [bioAr, setBioAr] = useState('');
  const [bioEn, setBioEn] = useState('');
  const [tourismlicense, setTourismlicense] = useState('');
  const [licenseFile, setLicenseFile] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [profilePhoto, setProfilePhoto] = useState('');
  const [licenseFileName, setLicenseFileName] = useState('');
  const [photoFileName, setPhotoFileName] = useState('');

  // Multi-select states as arrays
  const [languagesAr, setLanguagesAr] = useState<OptionType[]>([]);
  const [languagesEn, setLanguagesEn] = useState<OptionType[]>([]);
  const [coverageAreaAr, setCoverageAreaAr] = useState<OptionType[]>([]);
  const [coverageAreaEn, setCoverageAreaEn] = useState<OptionType[]>([]);
  const [specializationsAr, setSpecializationsAr] = useState<OptionType[]>([]);
  const [specializationsEn, setSpecializationsEn] = useState<OptionType[]>([]);

  // Raw file states
  const [licenseFileObj, setLicenseFileObj] = useState<File | null>(null);
  const [profilePhotoObj, setProfilePhotoObj] = useState<File | null>(null);

  // Fetch existing data on mount
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const data = await guideApi.getMyProfileData();
        if (data) {
          setNameAr(data.nameAr || data.NameAr || '');
          setNameEn(data.nameEn || data.NameEn || '');
          setBioAr(data.bioAr || data.BioAr || '');
          setBioEn(data.bioEn || data.BioEn || '');
          setTourismlicense(data.tourismlicense || data.Tourismlicense || '');
          setNationalId(data.idNumber || data.iDnumber || data.IDnumber || data.idphoto || data.Idphoto || '');

          // Helper to map string arrays to OptionType[]
          const toOptions = (arr: any) => {
            if (!arr) return [];
            if (typeof arr === 'string') return [{ value: arr, label: arr }];
            if (Array.isArray(arr)) return arr.map((s: string) => ({ value: s, label: s }));
            return [];
          };

          setLanguagesAr(toOptions(data.languagesAr || data.LanguagesAr));
          setLanguagesEn(toOptions(data.languagesEn || data.LanguagesEn));
          setCoverageAreaAr(toOptions(data.coverageAreaAr || data.CoverageAreaAr));
          setCoverageAreaEn(toOptions(data.coverageAreaEn || data.CoverageAreaEn));
          setSpecializationsAr(toOptions(data.specializationsAr || data.SpecializationsAr));
          setSpecializationsEn(toOptions(data.specializationsEn || data.SpecializationsEn));
          
          if (data.profilePhoto || data.ProfilePhoto) setPhotoFileName(isRTL ? 'ملف محفوظ مسبقاً' : 'Previously saved photo');
          if (data.tourismlicensePDF || data.TourismlicensePDF || data.licenseFile) setLicenseFileName(isRTL ? 'ملف محفوظ مسبقاً' : 'Previously saved license');
        }
      } catch (err) {
        console.error('Failed to fetch profile data', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [isRTL]);

  const toBase64 = (file: File): Promise<string> => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: 'licenseFile' | 'profilePhoto') => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (field === 'licenseFile') { 
      setLicenseFileObj(file); 
      setLicenseFileName(file.name); 
    } else { 
      setProfilePhotoObj(file); 
      setPhotoFileName(file.name); 
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (languagesAr.length === 0 || languagesEn.length === 0) {
      setError(isRTL ? 'يرجى اختيار اللغات' : 'Please select languages');
      return;
    }
    if (coverageAreaAr.length === 0 || coverageAreaEn.length === 0) {
      setError(isRTL ? 'يرجى اختيار مناطق التغطية' : 'Please select coverage areas');
      return;
    }
    if (specializationsAr.length === 0 || specializationsEn.length === 0) {
      setError(isRTL ? 'يرجى اختيار التخصصات' : 'Please select specializations');
      return;
    }

    const checkLength = (arr: OptionType[]) => arr.map(a => a.value).join(',').length;
    if (checkLength(languagesAr) > 300 || checkLength(languagesEn) > 300) {
      setError(isRTL ? 'إجمالي اللغات المختارة يتجاوز الحد المسموح (300 حرف)' : 'Total length of selected languages exceeds limit (300 chars)');
      return;
    }
    if (checkLength(coverageAreaAr) > 300 || checkLength(coverageAreaEn) > 300) {
      setError(isRTL ? 'إجمالي مناطق التغطية يتجاوز الحد المسموح (300 حرف)' : 'Total length of coverage areas exceeds limit (300 chars)');
      return;
    }
    if (checkLength(specializationsAr) > 300 || checkLength(specializationsEn) > 300) {
      setError(isRTL ? 'إجمالي التخصصات يتجاوز الحد المسموح (300 حرف)' : 'Total length of specializations exceeds limit (300 chars)');
      return;
    }
    if (nameAr.length > 50 || nameEn.length > 50 || tourismlicense.length > 50 || nationalId.length > 100) {
      setError(isRTL ? 'بعض الحقول النصية تجاوزت الحد الأقصى المسموح به' : 'Some text fields exceeded the maximum allowed length');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('NameAr', nameAr);
      formData.append('NameEn', nameEn);
      formData.append('BioAr', bioAr);
      formData.append('BioEn', bioEn);
      formData.append('Tourismlicense', tourismlicense);
      formData.append('IDnumber', nationalId); 
      
      if (profilePhotoObj) formData.append('ProfilePhoto', profilePhotoObj);
      if (licenseFileObj) formData.append('TourismlicensePDF', licenseFileObj);

      // Log for debugging
      console.log('Submitting Profile Data:');
      formData.forEach((value, key) => {
        if (value instanceof File) console.log(`${key}: File (${value.name})`);
        else console.log(`${key}: ${value}`);
      });

      // Append arrays with indices for .NET binding
      languagesAr.forEach((o, i) => formData.append(`LanguagesAr[${i}]`, o.value));
      languagesEn.forEach((o, i) => formData.append(`LanguagesEn[${i}]`, o.value));
      coverageAreaAr.forEach((o, i) => formData.append(`CoverageAreaAr[${i}]`, o.value));
      coverageAreaEn.forEach((o, i) => formData.append(`CoverageAreaEn[${i}]`, o.value));
      specializationsAr.forEach((o, i) => formData.append(`SpecializationsAr[${i}]`, o.value));
      specializationsEn.forEach((o, i) => formData.append(`SpecializationsEn[${i}]`, o.value));

      await guideApi.completeProfile(formData);
      
      // Redirect based on status after saving
      const statusRes = await guideApi.checkMyStatus();
      if (statusRes.status === 'NeedPayment') {
        window.location.href = '/guide/payment';
      } else if (statusRes.status === 'WaitingAdmin') {
        window.location.href = '/guide/waiting';
      } else if (statusRes.status === 'ActiveGuide') {
        window.location.href = '/guide/dashboard';
      } else {
        window.location.href = '/guide/payment'; // Default next step
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.response?.data;
      setError(typeof msg === 'string' ? msg : (isRTL ? 'حدث خطأ، حاول مجدداً' : 'An error occurred, try again'));
    } finally { setIsLoading(false); }
  };

  // react-select custom styles matching the design
  const selectStyles: StylesConfig<OptionType, true> = {
    control: (base, state) => ({
      ...base,
      backgroundColor: '#fff',
      borderColor: state.isFocused ? '#374151' : '#d1d5db',
      borderRadius: '0.75rem',
      padding: '0.35rem 0.25rem',
      boxShadow: state.isFocused ? '0 0 0 2px #374151' : 'none',
      '&:hover': { borderColor: '#374151' },
      fontFamily: 'var(--font-sans)',
      minHeight: '3.25rem',
    }),
    multiValue: (base) => ({
      ...base,
      backgroundColor: 'rgba(46, 125, 50, 0.1)',
      borderRadius: '0.5rem',
      padding: '1px 2px',
    }),
    multiValueLabel: (base) => ({
      ...base, color: '#374151', fontWeight: 600, fontSize: '0.85rem',
    }),
    multiValueRemove: (base) => ({
      ...base, color: '#374151', borderRadius: '0 0.5rem 0.5rem 0',
      '&:hover': { backgroundColor: 'rgba(46, 125, 50, 0.2)', color: '#c62828' },
    }),
    placeholder: (base) => ({ ...base, color: '#9ca3af', fontFamily: 'var(--font-sans)' }),
    menu: (base) => ({ ...base, borderRadius: '0.75rem', overflow: 'hidden', zIndex: 50 }),
    option: (base, state) => ({
      ...base,
      backgroundColor: state.isSelected ? '#374151' : state.isFocused ? 'rgba(46,125,50,0.08)' : '#fff',
      color: state.isSelected ? '#fff' : '#374151',
      fontFamily: 'var(--font-sans)', fontSize: '0.9rem',
    }),
  };

  const inputClass = `w-full bg-white border border-gray-300 text-gray-900 rounded-xl py-3.5 px-4 focus:outline-none focus:ring-2 focus:ring-[#374151] focus:border-transparent placeholder:text-gray-400 transition-all`;
  const labelClass = `block text-sm font-medium text-gray-700 px-1 mb-1.5`;
  const fontSans = { fontFamily: 'var(--font-sans)' };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: '#faf8f3' }} dir={isRTL ? 'rtl' : 'ltr'}>
      <header className="p-6 flex justify-end">
        <button onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}
          className="flex items-center gap-2 px-6 py-2 border border-gray-300 rounded-lg transition-all hover:border-[var(--luxury-gold)] hover:text-[var(--luxury-gold)] text-gray-600 bg-white"
          style={{ fontFamily: isRTL ? 'var(--font-sans)' : 'var(--font-serif)' }}>
          <Globe className="w-4 h-4" /><span className="text-sm">{isRTL ? 'English' : 'العربية'}</span>
        </button>
      </header>

      <main className="flex-grow flex items-center justify-center p-4 py-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-full h-full opacity-[0.03] pointer-events-none">
          <div className="absolute top-[20%] left-[-5%] w-[35%] h-[35%] bg-[#374151] rounded-full blur-[100px]" />
          <div className="absolute bottom-[20%] right-[-5%] w-[35%] h-[35%] bg-[var(--luxury-gold)] rounded-full blur-[100px]" />
        </div>

        <div className="w-full max-w-3xl bg-white border border-gray-100 rounded-3xl overflow-hidden shadow-2xl relative z-10">
          <div className="p-8 md:p-12">
            <div className="mb-8 text-center">
              <h1 className="text-3xl font-bold text-gray-900 mb-2" style={{ fontFamily: 'var(--font-serif)' }}>
                {isRTL ? 'أكمل ملفك الشخصي' : 'Complete Your Profile'}
              </h1>
              <p className="text-gray-500" style={fontSans}>{isRTL ? 'أدخل بياناتك المهنية للبدء كمرشد سياحي' : 'Enter your professional details to start as a tour guide'}</p>
            </div>

            <form onSubmit={handleProfileSubmit} className="space-y-6">
              {/* Names */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div><label className={labelClass} style={fontSans}>{isRTL ? 'الاسم بالعربي' : 'Name (Arabic)'}</label>
                  <input type="text" required className={inputClass} placeholder={isRTL ? 'مثال: أحمد' : 'Example: Ahmed'} value={nameAr} onChange={e => setNameAr(e.target.value)} maxLength={50} />
                  {nameAr.length >= 50 && <span className="text-red-500 text-xs mt-1 block">الحد الأقصى 50 حرف</span>}</div>
                <div><label className={labelClass} style={fontSans}>{isRTL ? 'الاسم بالإنجليزي' : 'Name (English)'}</label>
                  <input type="text" required className={inputClass} placeholder="Mohammed Ahmed" value={nameEn} onChange={e => setNameEn(e.target.value)} maxLength={50} />
                  {nameEn.length >= 50 && <span className="text-red-500 text-xs mt-1 block">Maximum 50 characters</span>}</div>
              </div>

              {/* Bio */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div><label className={labelClass} style={fontSans}>{isRTL ? 'النبذة بالعربي' : 'Bio (Arabic)'}</label>
                  <textarea required rows={3} className={`${inputClass} resize-none`} placeholder={isRTL ? 'تحدث عن خبرتك...' : 'Talk about your experience in Arabic...'} value={bioAr} onChange={e => setBioAr(e.target.value)} /></div>
                <div><label className={labelClass} style={fontSans}>{isRTL ? 'النبذة بالإنجليزي' : 'Bio (English)'}</label>
                  <textarea required rows={3} className={`${inputClass} resize-none`} placeholder={isRTL ? 'تحدث عن خبرتك بالإنجليزية...' : 'Talk about your experience...'} value={bioEn} onChange={e => setBioEn(e.target.value)} /></div>
              </div>

              {/* Languages - Multi-select */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div><label className={labelClass} style={fontSans}>{isRTL ? 'اللغات بالعربي' : 'Languages (Arabic)'}</label>
                  <Select<OptionType, true> isMulti options={languageOptionsAr} value={languagesAr}
                    onChange={(val: MultiValue<OptionType>) => setLanguagesAr([...val])}
                    styles={selectStyles} placeholder={isRTL ? 'اختر اللغات...' : 'Select languages...'} noOptionsMessage={() => isRTL ? 'لا توجد خيارات' : 'No options'}
                    classNamePrefix="rs" /></div>
                <div><label className={labelClass} style={fontSans}>{isRTL ? 'اللغات بالإنجليزي' : 'Languages (English)'}</label>
                  <Select<OptionType, true> isMulti options={languageOptionsEn} value={languagesEn}
                    onChange={(val: MultiValue<OptionType>) => setLanguagesEn([...val])}
                    styles={selectStyles} placeholder={isRTL ? 'اختر اللغات...' : 'Select languages...'} noOptionsMessage={() => isRTL ? 'لا توجد خيارات' : 'No options'}
                    classNamePrefix="rs" /></div>
              </div>

              {/* Coverage Areas - Multi-select */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div><label className={labelClass} style={fontSans}>{isRTL ? 'مناطق التغطية بالعربي' : 'Coverage Areas (Arabic)'}</label>
                  <Select<OptionType, true> isMulti options={coverageOptionsAr} value={coverageAreaAr}
                    onChange={(val: MultiValue<OptionType>) => setCoverageAreaAr([...val])}
                    styles={selectStyles} placeholder={isRTL ? 'اختر المناطق...' : 'Select areas...'} noOptionsMessage={() => isRTL ? 'لا توجد خيارات' : 'No options'}
                    classNamePrefix="rs" /></div>
                <div><label className={labelClass} style={fontSans}>{isRTL ? 'مناطق التغطية بالإنجليزي' : 'Coverage Areas (English)'}</label>
                  <Select<OptionType, true> isMulti options={coverageOptionsEn} value={coverageAreaEn}
                    onChange={(val: MultiValue<OptionType>) => setCoverageAreaEn([...val])}
                    styles={selectStyles} placeholder={isRTL ? 'اختر المناطق...' : 'Select areas...'} noOptionsMessage={() => isRTL ? 'لا توجد خيارات' : 'No options'}
                    classNamePrefix="rs" /></div>
              </div>

              {/* Specializations - Multi-select */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div><label className={labelClass} style={fontSans}>{isRTL ? 'التخصصات بالعربي' : 'Specializations (Arabic)'}</label>
                  <Select<OptionType, true> isMulti options={specOptionsAr} value={specializationsAr}
                    onChange={(val: MultiValue<OptionType>) => setSpecializationsAr([...val])}
                    styles={selectStyles} placeholder={isRTL ? 'اختر التخصصات...' : 'Select specializations...'} noOptionsMessage={() => isRTL ? 'لا توجد خيارات' : 'No options'}
                    classNamePrefix="rs" /></div>
                <div><label className={labelClass} style={fontSans}>{isRTL ? 'التخصصات بالإنجليزي' : 'Specializations (English)'}</label>
                  <Select<OptionType, true> isMulti options={specOptionsEn} value={specializationsEn}
                    onChange={(val: MultiValue<OptionType>) => setSpecializationsEn([...val])}
                    styles={selectStyles} placeholder={isRTL ? 'اختر التخصصات...' : 'Select specializations...'} noOptionsMessage={() => isRTL ? 'لا توجد خيارات' : 'No options'}
                    classNamePrefix="rs" /></div>
              </div>

              {/* ID Number and Tourism License Number */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className={labelClass} style={fontSans}>{isRTL ? 'رقم الهوية' : 'National ID Number'}</label>
                  <div className="relative">
                    <FileText className={`absolute top-3.5 ${isRTL ? 'right-3' : 'left-3'} w-5 h-5 text-gray-400`} />
                    <input type="text" required className={`${inputClass} ${isRTL ? 'pr-10' : 'pl-10'}`} placeholder={isRTL ? 'أدخل رقم الهوية' : 'Enter national ID number'} value={nationalId} onChange={e => setNationalId(e.target.value)} maxLength={100} />
                    {nationalId.length >= 100 && <span className="text-red-500 text-xs mt-1 block">الحد الأقصى 100 حرف</span>}
                  </div>
                </div>
                <div>
                  <label className={labelClass} style={fontSans}>{isRTL ? 'رقم رخصة السياحة' : 'Tourism License Number'}</label>
                  <div className="relative">
                    <Award className={`absolute top-3.5 ${isRTL ? 'right-3' : 'left-3'} w-5 h-5 text-gray-400`} />
                    <input type="text" required className={`${inputClass} ${isRTL ? 'pr-10' : 'pl-10'}`} placeholder={isRTL ? 'أدخل رقم رخصة السياحة' : 'Enter tourism license number'} value={tourismlicense} onChange={e => setTourismlicense(e.target.value)} maxLength={50} />
                    {tourismlicense.length >= 50 && <span className="text-red-500 text-xs mt-1 block">الحد الأقصى 50 حرف</span>}
                  </div>
                </div>
              </div>

              {/* File Uploads */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className={labelClass} style={fontSans}>{isRTL ? 'رخصة السياحة (PDF)' : 'Tourism License (PDF)'}</label>
                  <div className="relative border-2 border-dashed border-gray-300 rounded-xl p-4 text-center hover:border-[#374151] transition-colors cursor-pointer bg-gray-50 group">
                    <input type="file" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" accept=".pdf,image/*" onChange={e => handleFileChange(e, 'licenseFile')} />
                    <FileText className="w-6 h-6 text-gray-400 mx-auto mb-1 group-hover:text-[#374151]" />
                    <p className="text-xs text-gray-500 truncate" style={fontSans}>{licenseFileName || (isRTL ? 'رفع الرخصة' : 'Upload License')}</p>
                    {licenseFileObj && <CheckCircle2 className="w-4 h-4 text-[#d4af37] mx-auto mt-1" />}
                  </div>
                </div>
                <div>
                  <label className={labelClass} style={fontSans}>{isRTL ? 'الصورة الشخصية' : 'Profile Photo'}</label>
                  <div className="relative border-2 border-dashed border-gray-300 rounded-xl p-4 text-center hover:border-[#374151] transition-colors cursor-pointer bg-gray-50 group">
                    <input type="file" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" accept="image/*" onChange={e => handleFileChange(e, 'profilePhoto')} />
                    <Camera className="w-6 h-6 text-gray-400 mx-auto mb-1 group-hover:text-[#374151]" />
                    <p className="text-xs text-gray-500 truncate" style={fontSans}>{photoFileName || (isRTL ? 'رفع الصورة' : 'Upload Photo')}</p>
                    {profilePhotoObj && <CheckCircle2 className="w-4 h-4 text-[#d4af37] mx-auto mt-1" />}
                  </div>
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700">
                  <AlertCircle className="w-5 h-5 shrink-0" /><p className="text-sm font-medium" style={fontSans}>{error}</p>
                </div>
              )}

              {/* ── Terms & Conditions checkbox ─────────────────────────────── */}
              <div className="flex items-center gap-3 py-3 px-4 rounded-xl border border-gray-200 bg-gray-50" dir="rtl">
                {/* Custom checkbox */}
                <button
                  type="button"
                  onClick={() => setAgreedToTerms(v => !v)}
                  className={`shrink-0 w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${
                    agreedToTerms
                      ? 'bg-[#374151] border-[#374151]'
                      : 'bg-white border-gray-300 hover:border-[#374151]'
                  }`}
                  aria-checked={agreedToTerms}
                  role="checkbox"
                >
                  {agreedToTerms && (
                    <svg className="w-3 h-3 text-white" viewBox="0 0 12 12" fill="none">
                      <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </button>

                <span className="text-sm font-bold text-gray-700" style={fontSans}>
                  أقر وأوافق على{' '}
                  <button
                    type="button"
                    onClick={() => setShowTermsModal(true)}
                    className="text-blue-600 underline cursor-pointer hover:text-blue-800 transition-colors font-black"
                  >
                    ميثاق العمل والبنود المهنية للموقع
                  </button>
                  <span className="text-red-500 mr-1">*</span>
                </span>

              </div>


              <button
                type="submit"
                disabled={isLoading || !agreedToTerms}
                className={`w-full py-4 mt-2 rounded-xl text-white font-bold text-lg shadow-xl transition-all
                  flex items-center justify-center gap-3
                  ${
                    !agreedToTerms
                      ? 'opacity-40 cursor-not-allowed'
                      : 'hover:scale-[1.02] active:scale-[0.98] hover:shadow-2xl'
                  }`}
                style={{ backgroundColor: '#374151', ...fontSans }}
              >
                {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'إرسال البيانات'}

              </button>
            </form>
          </div>
        </div>
      </main>

      {/* ── Terms & Conditions Modal ─────────────────────────────────────── */}
      {showTermsModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}
          onClick={() => setShowTermsModal(false)}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-8 relative animate-in fade-in zoom-in-95 duration-200"
            dir="rtl"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-2xl bg-[#374151]/10 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-[#374151]" />
              </div>
              <div>
                <h2 className="text-lg font-black text-gray-900" style={fontSans}>الشروط والأحكام المهنية</h2>
                <p className="text-xs text-gray-400" style={fontSans}>البنود الملزمة للمرشد السياحي</p>
              </div>
            </div>

            {/* The 3 professional clauses */}
            <div className="space-y-4 mb-8">
              {[
                'يمنع منعاً باتاً تواصل المرشد السياحي مع السياح خارج إطار المنصة الرسمي أو تبادل وسائل تواصل خارجية.',
                'يتم تحصيل كامل قيمة الرحلة من السائح عبر الموقع مباشرة، وتلتزم المنصة بتحويل مستحقات المرشد بعد انتهاء الرحلة بنجاح مع خصم نسبة عمولة المنصة.',
                'يحق لإدارة الموقع استبعاد وتجميد حساب المرشد السياحي نهائياً في حال تكرار الشكاوى ضده أو الإخلال بأداء المهنة وقواعد السلامة.',
              ].map((clause, i) => (
                <div key={i} className="flex items-start gap-3">
                  <span className="shrink-0 w-7 h-7 rounded-full bg-[#374151] text-white text-xs font-black flex items-center justify-center mt-0.5 shadow-sm">
                    {i + 1}
                  </span>
                  <p className="text-sm text-gray-700 leading-relaxed font-medium" style={fontSans}>{clause}</p>
                </div>
              ))}
            </div>

            {/* Close button */}
            <button
              type="button"
              onClick={() => setShowTermsModal(false)}
              className="w-full py-3 rounded-xl font-black text-white text-base transition-all hover:opacity-90 active:scale-[0.98]"
              style={{ backgroundColor: '#374151', fontFamily: 'var(--font-sans)' }}
            >
              إغلاق
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
