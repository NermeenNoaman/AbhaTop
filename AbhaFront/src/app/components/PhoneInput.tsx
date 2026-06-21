import { ChevronDown } from 'lucide-react';

export interface Country {
  code: string;
  dialCode: string;
  name: string;
  nameEn: string;
  flag: string;
  phoneLength: number; // expected number of digits AFTER removing country code & leading zero
}

export const COUNTRIES: Country[] = [
  { code: 'SA', dialCode: '966', name: 'السعودية',         nameEn: 'Saudi Arabia',   flag: '🇸🇦', phoneLength: 9  },
  { code: 'EG', dialCode: '20',  name: 'مصر',              nameEn: 'Egypt',           flag: '🇪🇬', phoneLength: 10 },
  { code: 'AE', dialCode: '971', name: 'الإمارات',         nameEn: 'UAE',             flag: '🇦🇪', phoneLength: 9  },
  { code: 'KW', dialCode: '965', name: 'الكويت',           nameEn: 'Kuwait',          flag: '🇰🇼', phoneLength: 8  },
  { code: 'QA', dialCode: '974', name: 'قطر',              nameEn: 'Qatar',           flag: '🇶🇦', phoneLength: 8  },
  { code: 'BH', dialCode: '973', name: 'البحرين',          nameEn: 'Bahrain',         flag: '🇧🇭', phoneLength: 8  },
  { code: 'OM', dialCode: '968', name: 'عُمان',            nameEn: 'Oman',            flag: '🇴🇲', phoneLength: 8  },
  { code: 'JO', dialCode: '962', name: 'الأردن',           nameEn: 'Jordan',          flag: '🇯🇴', phoneLength: 9  },
  { code: 'LB', dialCode: '961', name: 'لبنان',            nameEn: 'Lebanon',         flag: '🇱🇧', phoneLength: 8  },
  { code: 'SY', dialCode: '963', name: 'سوريا',            nameEn: 'Syria',           flag: '🇸🇾', phoneLength: 9  },
  { code: 'IQ', dialCode: '964', name: 'العراق',           nameEn: 'Iraq',            flag: '🇮🇶', phoneLength: 10 },
  { code: 'YE', dialCode: '967', name: 'اليمن',            nameEn: 'Yemen',           flag: '🇾🇪', phoneLength: 9  },
  { code: 'LY', dialCode: '218', name: 'ليبيا',            nameEn: 'Libya',           flag: '🇱🇾', phoneLength: 9  },
  { code: 'TN', dialCode: '216', name: 'تونس',             nameEn: 'Tunisia',         flag: '🇹🇳', phoneLength: 8  },
  { code: 'DZ', dialCode: '213', name: 'الجزائر',          nameEn: 'Algeria',         flag: '🇩🇿', phoneLength: 9  },
  { code: 'MA', dialCode: '212', name: 'المغرب',           nameEn: 'Morocco',         flag: '🇲🇦', phoneLength: 9  },
  { code: 'SD', dialCode: '249', name: 'السودان',          nameEn: 'Sudan',           flag: '🇸🇩', phoneLength: 9  },
  { code: 'PS', dialCode: '970', name: 'فلسطين',           nameEn: 'Palestine',       flag: '🇵🇸', phoneLength: 9  },
  { code: 'TR', dialCode: '90',  name: 'تركيا',            nameEn: 'Turkey',          flag: '🇹🇷', phoneLength: 10 },
  { code: 'PK', dialCode: '92',  name: 'باكستان',          nameEn: 'Pakistan',        flag: '🇵🇰', phoneLength: 10 },
  { code: 'IN', dialCode: '91',  name: 'الهند',            nameEn: 'India',           flag: '🇮🇳', phoneLength: 10 },
  { code: 'GB', dialCode: '44',  name: 'المملكة المتحدة',  nameEn: 'United Kingdom',  flag: '🇬🇧', phoneLength: 10 },
  { code: 'US', dialCode: '1',   name: 'الولايات المتحدة', nameEn: 'United States',   flag: '🇺🇸', phoneLength: 10 },
  { code: 'DE', dialCode: '49',  name: 'ألمانيا',          nameEn: 'Germany',         flag: '🇩🇪', phoneLength: 10 },
  { code: 'FR', dialCode: '33',  name: 'فرنسا',            nameEn: 'France',          flag: '🇫🇷', phoneLength: 9  },
];

interface PhoneInputProps {
  value: string;       // raw phone digits — no country code, no leading zero
  dialCode: string;    // selected country dial code e.g. "966"
  onChange: (phone: string, dialCode: string) => void;
  placeholder?: string;
  isRTL?: boolean;
  required?: boolean;
}

export default function PhoneInput({
  value,
  dialCode,
  onChange,
  placeholder = '501234567',
  isRTL = false,
  required = false,
}: PhoneInputProps) {
  const selected = COUNTRIES.find(c => c.dialCode === dialCode) ?? COUNTRIES[0];

  const handlePhoneChange = (raw: string) => {
    let digits = raw.replace(/\D/g, '');
    if (digits.startsWith('0')) digits = digits.slice(1);
    onChange(digits, dialCode);
  };

  const handleCountryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onChange(value, e.target.value);
  };

  return (
    // ─── Outer wrapper: always LTR so country-code sits on the LEFT, number on the RIGHT ───
    // We override the page direction here to keep layout consistent regardless of RTL/LTR page.
    <div
      dir="ltr"
      className="flex rounded-xl border-2 border-gray-100 focus-within:border-black overflow-hidden transition-all bg-white w-full"
    >
      {/* ── Country Selector ── */}
      <div className="relative flex items-center shrink-0 bg-gray-50 border-r border-gray-100">
        {/* Decorative label: flag + dial code + chevron */}
        <div className="flex items-center gap-1 px-3 py-3.5 pointer-events-none select-none">
          <span className="text-xl leading-none">{selected.flag}</span>
          <span className="text-xs font-bold text-gray-600">+{selected.dialCode}</span>
          <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
        </div>

        {/* Invisible <select> overlaid on top — browser handles the dropdown natively */}
        <select
          value={dialCode}
          onChange={handleCountryChange}
          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
          title={isRTL ? 'اختر كود الدولة' : 'Select country code'}
        >
          {COUNTRIES.map(c => (
            <option key={c.code} value={c.dialCode}>
              {c.flag}  {isRTL ? c.name : c.nameEn}  (+{c.dialCode})
            </option>
          ))}
        </select>
      </div>

      {/* ── Phone Number Text Input ── */}
      <input
        type="tel"
        required={required}
        inputMode="numeric"
        value={value}
        onChange={e => handlePhoneChange(e.target.value)}
        placeholder={placeholder}
        dir="ltr"
        className="flex-1 bg-white text-gray-900 py-3.5 px-4 focus:outline-none font-bold placeholder:text-gray-300 placeholder:font-normal min-w-0"
        style={{ fontFamily: 'monospace' }}
      />
    </div>
  );
}
