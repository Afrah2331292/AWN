// شعار عون: يد داعمة (القوس الأبيض) ترفع طالباً (الدائرة الذهبية) نحو النجاح
export default function Logo({ size = 'md' }) {
  return (
    <span className={`logo ${size}`}>
      <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="awnG" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#2a7a63" /><stop offset="1" stopColor="#0f3d31" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="18" fill="url(#awnG)" />
        <rect x="3.5" y="3.5" width="57" height="57" rx="15" fill="none" stroke="#e3c06a" strokeOpacity=".55" />
        <path d="M11 30c0 14 9.5 23 21 23s21-9 21-23" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
        <circle cx="32" cy="30" r="9.5" fill="#e3c06a" />
        <circle cx="32" cy="30" r="3.6" fill="#0f3d31" fillOpacity=".25" />
        <path d="M32 9v4M19 13l2.6 2.6M45 13l-2.6 2.6" stroke="#e3c06a" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      <span className="logo-text"><span className="logo-ar">عون</span><span className="logo-en">Awn</span></span>
    </span>
  );
}
