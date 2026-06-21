import { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { employeeService, CreateEmployeeDto, Employee } from '../../services/employeeService';
import { UserPlus, Save, Loader2, Phone, Lock, User, CheckCircle2, ArrowRight, Trash2, AlertTriangle, X, Eye, EyeOff } from 'lucide-react';

export default function AdminEmployees() {
  const { isRTL } = useLanguage();
  const [view, setView] = useState<'list' | 'create'>('list');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [deleteModal, setDeleteModal] = useState<{ show: boolean, empId: string | number | null, empName: string }>({
    show: false,
    empId: null,
    empName: ''
  });
  const [isDeleting, setIsDeleting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  const [formData, setFormData] = useState<CreateEmployeeDto>({
    fullName: '',
    phoneNumber: '',
    password: ''
  });

  // ─── Country code selector ───
  const COUNTRIES = [
    { code: '+966', flag: '🇸🇦', name: 'السعودية',  digits: 9  },
    { code: '+20',  flag: '🇪🇬', name: 'مصر',       digits: 10 },
    { code: '+971', flag: '🇦🇪', name: 'الإمارات', digits: 9  },
    { code: '+974', flag: '🇶🇦', name: 'قطر',       digits: 8  },
    { code: '+965', flag: '🇰🇼', name: 'الكويت',   digits: 8  },
    { code: '+973', flag: '🇧🇭', name: 'البحرين',  digits: 8  },
    { code: '+968', flag: '🇴🇲', name: 'عُمان',    digits: 8  },
    { code: '+962', flag: '🇯🇴', name: 'الأردن',   digits: 9  },
    { code: '+961', flag: '🇱🇧', name: 'لبنان',    digits: 8  },
    { code: '+963', flag: '🇸🇾', name: 'سوريا',    digits: 9  },
    { code: '+967', flag: '🇾🇪', name: 'اليمن',    digits: 9  },
    { code: '+218', flag: '🇱🇾', name: 'ليبيا',    digits: 9  },
    { code: '+216', flag: '🇹🇳', name: 'تونس',     digits: 8  },
    { code: '+213', flag: '🇩🇿', name: 'الجزائر',  digits: 9  },
    { code: '+212', flag: '🇲🇦', name: 'المغرب',   digits: 9  },
    { code: '+249', flag: '🇸🇩', name: 'السودان',  digits: 9  },
  ];
  const [selectedCountry, setSelectedCountry] = useState(COUNTRIES[0]);
  const [localPhone, setLocalPhone] = useState('');

  // Validate localPhone against selected country digit length
  const expectedDigits = selectedCountry.digits;
  const cleanPhone = localPhone.replace(/\D/g, '').replace(/^0+/, '');
  const isPhoneInvalid = localPhone.length > 0 && cleanPhone.length !== expectedDigits;
  const phoneHint = `أدخل ${expectedDigits} أرقام بعد كود الدولة (بدون الصفر الأول)`;

  const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
  const isPasswordInvalid = formData.password.length > 0 && !PASSWORD_REGEX.test(formData.password);

  useEffect(() => {
    if (view === 'list') {
      fetchEmployees();
    }
  }, [view]);

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const data = await employeeService.getAllEmployees();
      setEmployees(data);
    } catch (error) {
      console.error('Failed to fetch employees', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = localPhone.replace(/\D/g, '').replace(/^0+/, '');
    if (clean.length !== selectedCountry.digits) {
      window.alert(`رقم الجوال غير صحيح. يجب أن يكون ${selectedCountry.digits} أرقام بعد كود الدولة.`);
      return;
    }
    const fullPhone = selectedCountry.code.replace('+', '') + clean;
    try {
      setSubmitting(true);
      setSuccess(false);
      await employeeService.createEmployee({ ...formData, phoneNumber: fullPhone });
      setSuccess(true);
      setFormData({ fullName: '', phoneNumber: '', password: '' });
      setLocalPhone('');
      setTimeout(() => {
        setSuccess(false);
        setView('list');
      }, 2000);
    } catch (error: any) {
      console.error('Failed to create employee', error);
      const msg = error.response?.data?.message || error.message || 'Error';
      window.alert((isRTL ? 'فشل إنشاء الحساب: ' : 'Failed to create account: ') + msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteModal.empId) return;
    try {
      setIsDeleting(true);
      await employeeService.deleteEmployee(deleteModal.empId);
      setEmployees(prev => prev.filter(e => e.id !== deleteModal.empId));
      setDeleteModal({ show: false, empId: null, empName: '' });
    } catch (error: any) {
      console.error('Failed to delete employee', error);
      window.alert(isRTL ? 'فشل حذف الموظف' : 'Failed to delete employee');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8" dir="rtl">
      {/* Header */}
      <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-black text-gray-900 mb-2 font-serif">إدارة الموظفين</h1>
          <p className="text-gray-500 font-medium">إدارة حسابات موظفي النظام ومنحهم الصلاحيات اللازمة</p>
        </div>
        {view === 'list' && (
          <button 
            onClick={() => setView('create')}
            className="flex items-center gap-2 bg-[var(--luxury-gold)] text-black px-6 py-3 rounded-2xl font-black hover:scale-105 transition-all shadow-md"
          >
            <UserPlus className="w-5 h-5" />
            <span>إضافة موظف جديد</span>
          </button>
        )}
        {view === 'create' && (
          <button 
            onClick={() => setView('list')}
            className="flex items-center gap-2 text-gray-600 hover:text-black font-bold"
          >
            <ArrowRight className="w-5 h-5" />
            <span>العودة للقائمة</span>
          </button>
        )}
      </div>

      {view === 'list' ? (
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          {loading ? (
            <div className="flex justify-center items-center py-20">
              <Loader2 className="w-10 h-10 animate-spin text-[var(--luxury-gold)]" />
            </div>
          ) : employees.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="px-8 py-5 font-bold text-gray-700">الاسم الكامل</th>
                    <th className="px-8 py-5 font-bold text-gray-700">رقم الجوال</th>
                    <th className="px-8 py-5 font-bold text-gray-700 text-center">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {employees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-gray-50 transition-colors group">
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold">
                            {emp.fullName.charAt(0)}
                          </div>
                          <span className="font-bold text-gray-900">{emp.fullName}</span>
                        </div>
                      </td>
                      <td className="px-8 py-5 font-medium text-gray-600" dir="ltr">{emp.phoneNumber}</td>
                      <td className="px-8 py-5 text-center">
                        <button 
                          onClick={() => setDeleteModal({ show: true, empId: emp.id, empName: emp.fullName })}
                          className="p-2 text-gray-400 hover:text-red-600 transition-colors bg-gray-50 hover:bg-red-50 rounded-xl"
                          title="حذف الموظف"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-20 text-center space-y-4">
              <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto text-gray-300">
                <User className="w-10 h-10" />
              </div>
              <div className="text-gray-500">لا يوجد موظفون مضافون حالياً</div>
              <button 
                onClick={() => setView('create')}
                className="text-[var(--luxury-gold)] font-bold hover:underline"
              >
                قم بإضافة أول موظف الآن
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in slide-in-from-bottom-4">
          {/* Form Section */}
          <div className="lg:col-span-2">
            <form onSubmit={handleSubmit} className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-700">الاسم الكامل للموظف</label>
                  <div className="relative">
                    <User className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input 
                      required
                      type="text" 
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleChange}
                      placeholder="أدخل الاسم الرباعي"
                      className="w-full border-2 border-gray-100 rounded-2xl pr-12 pl-5 py-4 focus:ring-2 focus:ring-[var(--luxury-gold)] focus:border-transparent outline-none font-medium transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-700">رقم الجوال (اسم المستخدم)</label>
                  <div className="flex gap-2 items-stretch">
                    {/* Country Code Dropdown */}
                    <div className="relative shrink-0">
                      <select
                        value={selectedCountry.code}
                        onChange={e => {
                          const found = COUNTRIES.find(c => c.code === e.target.value);
                          if (found) setSelectedCountry(found);
                          setLocalPhone('');
                        }}
                        className="h-full appearance-none border-2 border-gray-100 rounded-2xl px-3 py-4 pr-8 focus:ring-2 focus:ring-[var(--luxury-gold)] focus:border-transparent outline-none font-bold text-sm bg-gray-50 cursor-pointer min-w-[120px]"
                        dir="rtl"
                        style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'left 8px center' }}
                      >
                        {COUNTRIES.map(c => (
                          <option key={c.code} value={c.code}>
                            {c.flag} {c.name} ({c.code})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Phone Number Input */}
                    <div className="relative flex-1">
                      <Phone className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        required
                        type="tel"
                        value={localPhone}
                        onChange={e => setLocalPhone(e.target.value.replace(/[^0-9]/g, ''))}
                        placeholder={`${'X'.repeat(selectedCountry.digits)} (بدون الصفر)`}
                        maxLength={selectedCountry.digits + 1}
                        className={`w-full border-2 rounded-2xl pr-12 pl-5 py-4 focus:ring-2 focus:ring-[var(--luxury-gold)] focus:border-transparent outline-none font-medium transition-all text-left ${
                          isPhoneInvalid ? 'border-red-300 bg-red-50' : 'border-gray-100'
                        }`}
                        dir="ltr"
                      />
                    </div>
                  </div>
                  {/* Phone hint */}
                  <p className="text-xs text-gray-400 px-1">
                    {selectedCountry.flag} {selectedCountry.name} {selectedCountry.code} — {phoneHint}
                  </p>
                  {isPhoneInvalid && (
                    <p className="flex items-center gap-1.5 text-xs font-bold text-red-500 px-1">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      رقم الجوال يجب أن يكون {expectedDigits} أرقام بدون الصفر الأول (أدخلت {cleanPhone.length})
                    </p>
                  )}
                  {/* Preview of full number */}
                  {cleanPhone.length > 0 && !isPhoneInvalid && (
                    <p className="text-xs text-green-600 font-bold px-1">
                      ✅ الرقم الكامل: {selectedCountry.code}{cleanPhone}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-700">كلمة المرور</label>
                  <div className="relative">
                    <Lock className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input 
                      required
                      type={showPassword ? "text" : "password"} 
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="••••••••"
                      className="w-full border-2 border-gray-100 rounded-2xl pr-12 pl-12 py-4 focus:ring-2 focus:ring-[var(--luxury-gold)] focus:border-transparent outline-none font-medium transition-all text-left"
                      dir="ltr"
                    />
                    <button 
                      type="button" 
                      onClick={() => setShowPassword(!showPassword)} 
                      className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center text-gray-400 hover:text-gray-700 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  {isPasswordInvalid && (
                    <p className="flex items-start gap-1.5 text-xs font-bold text-red-500 px-1 mt-2">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      يجب أن تحتوي كلمة المرور على 8 أحرف على الأقل، تتضمن حروفاً كبيرة وصغيرة، وأرقاماً، ورموزاً خاصة
                    </p>
                  )}
                </div>
              </div>

              <button 
                type="submit" 
                disabled={submitting || isPasswordInvalid || formData.password.length === 0 || isPhoneInvalid || cleanPhone.length === 0}
                className="w-full flex items-center justify-center gap-3 bg-[#1e293b] text-white py-5 rounded-2xl font-black text-lg hover:shadow-2xl hover:scale-[1.02] transition-all disabled:opacity-70 shadow-xl"
              >
                {submitting ? <Loader2 className="w-6 h-6 animate-spin" /> : <Save className="w-6 h-6" />}
                <span>تفعيل حساب الموظف</span>
              </button>

              {success && (
                <div className="flex items-center gap-2 text-green-600 bg-green-50 p-4 rounded-xl border border-green-100 animate-in fade-in slide-in-from-top-2">
                  <CheckCircle2 className="w-5 h-5" />
                  <span className="font-bold">تم إنشاء الحساب بنجاح! جاري العودة للقائمة...</span>
                </div>
              )}
            </form>
          </div>

          {/* Info Section */}
          <div className="space-y-6">
            <div className="bg-indigo-900 text-white p-8 rounded-3xl shadow-xl space-y-4">
              <h3 className="text-xl font-bold">صلاحيات الموظف</h3>
              <ul className="space-y-3 opacity-90 text-sm leading-relaxed">
                <li className="flex gap-2">
                  <span className="text-[var(--luxury-gold)] font-bold">✓</span>
                  <span>إدارة المنتجات في متجر الهدايا.</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-[var(--luxury-gold)] font-bold">✓</span>
                  <span>متابعة الحجوزات والطلبات.</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-[var(--luxury-gold)] font-bold">✓</span>
                  <span>متابعة الدردشة بين السياح والمرشدين.</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-red-400 font-bold">✗</span>
                  <span>لا يمكن للموظف تغيير إعدادات النظام المالية.</span>
                </li>
              </ul>
            </div>

            <div className="bg-amber-50 border border-amber-100 p-6 rounded-3xl">
              <h4 className="font-bold text-amber-900 mb-2">تنبيه أمني</h4>
              <p className="text-amber-800 text-sm leading-relaxed opacity-80">
                يرجى تزويد الموظف بكلمة مرور قوية.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal.show && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[2.5rem] w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="p-8 text-center space-y-6">
              <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-2">
                <AlertTriangle className="w-10 h-10 text-red-500" />
              </div>
              
              <div className="space-y-2">
                <h3 className="text-2xl font-black text-gray-900 font-serif">حذف الموظف؟</h3>
                <p className="text-gray-500 leading-relaxed font-medium">
                  هل أنت متأكد أنك تريد حذف الموظف <span className="text-red-600 font-bold">"{deleteModal.empName}"</span>؟ 
                  لن يستطيع تسجيل الدخول مرة أخرى.
                </p>
              </div>

              <div className="flex gap-4 pt-2">
                <button
                  onClick={() => setDeleteModal({ show: false, empId: null, empName: '' })}
                  disabled={isDeleting}
                  className="flex-1 px-6 py-4 rounded-2xl bg-gray-100 text-gray-600 font-black hover:bg-gray-200 transition-all disabled:opacity-50"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="flex-1 px-6 py-4 rounded-2xl bg-red-600 text-white font-black hover:bg-red-700 transition-all shadow-lg shadow-red-200 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isDeleting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Trash2 className="w-5 h-5" />}
                  <span>حذف الآن</span>
                </button>
              </div>
            </div>
            
            <button 
              onClick={() => setDeleteModal({ show: false, empId: null, empName: '' })}
              className="absolute top-6 left-6 p-2 text-gray-400 hover:text-gray-900 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
