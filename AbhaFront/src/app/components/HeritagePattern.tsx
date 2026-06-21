export function HeritagePattern({ className = '' }: { className?: string }) {
  return (
    <div className={`heritage-pattern ${className}`}>
      <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="triangles" x="0" y="0" width="80" height="40" patternUnits="userSpaceOnUse">
            {/* Triangles pattern */}
            <polygon points="10,5 20,5 15,15" fill="#2d5016" opacity="0.15" />
            <polygon points="30,5 40,5 35,15" fill="#f97316" opacity="0.15" />
            <polygon points="50,5 60,5 55,15" fill="#d4af37" opacity="0.15" />
            <polygon points="70,5 80,5 75,15" fill="#dc2626" opacity="0.15" />
            
            {/* Diamond pattern */}
            <polygon points="15,25 20,30 15,35 10,30" fill="#1e40af" opacity="0.1" />
            <polygon points="35,25 40,30 35,35 30,30" fill="#2d5016" opacity="0.1" />
            <polygon points="55,25 60,30 55,35 50,30" fill="#f97316" opacity="0.1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#triangles)" />
      </svg>
    </div>
  );
}

export function HeritageBorder({ className = '' }: { className?: string }) {
  return (
    <div className={`w-full h-4 ${className}`} style={{
      background: `repeating-linear-gradient(
        90deg,
        #2d5016 0px,
        #2d5016 20px,
        #f97316 20px,
        #f97316 40px,
        #d4af37 40px,
        #d4af37 60px,
        #1e40af 60px,
        #1e40af 80px
      )`,
      opacity: 0.3
    }} />
  );
}

export function QattDivider() {
  return (
    <div className="w-full overflow-hidden py-4" style={{ backgroundColor: 'white' }}>
      <div className="w-full flex justify-center" style={{ height: '80px' }}>
        <svg width="100%" height="80" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="asiri" x="0" y="0" width="120" height="80" patternUnits="userSpaceOnUse">
              <rect width="120" height="80" fill="#ffffff" />
              
              <rect x="0" y="0" width="120" height="3" fill="#2b3b6c" />
              <rect x="0" y="5" width="120" height="1" fill="#2b3b6c" />
              
              <g stroke="#2b3b6c" strokeWidth="1.5" fill="none">
                <polygon points="0,8 40,8 20,38" />
                <polygon points="6,8 34,8 20,30" />
                <polygon points="12,8 28,8 20,21" fill="#15803d" />
                <line x1="20" y1="38" x2="20" y2="62" />
                <polyline points="15,44 20,50 25,44" />
                <polyline points="15,50 20,56 25,50" />
                <polyline points="15,56 20,62 25,56" />
              </g>
              
              <g stroke="#2b3b6c" strokeWidth="1.5" fill="none" transform="translate(40, 0)">
                <polygon points="0,8 40,8 20,38" />
                <polygon points="6,8 34,8 20,30" />
                <polygon points="12,8 28,8 20,21" fill="#d4af37" />
                <line x1="20" y1="38" x2="20" y2="62" />
                <polyline points="15,44 20,50 25,44" />
                <polyline points="15,50 20,56 25,50" />
                <polyline points="15,56 20,62 25,56" />
              </g>
              
              <g stroke="#2b3b6c" strokeWidth="1.5" fill="none" transform="translate(80, 0)">
                <polygon points="0,8 40,8 20,38" />
                <polygon points="6,8 34,8 20,30" />
                <polygon points="12,8 28,8 20,21" fill="#dc2626" />
                <line x1="20" y1="38" x2="20" y2="62" />
                <polyline points="15,44 20,50 25,44" />
                <polyline points="15,50 20,56 25,50" />
                <polyline points="15,56 20,62 25,56" />
              </g>
              
              <polyline points="-5,36 0,14 5,36" stroke="#2b3b6c" strokeWidth="1.5" fill="none" />
              <g stroke="#d4af37" strokeWidth="1.5" fill="none">
                <line x1="0" y1="14" x2="0" y2="32" />
                <polyline points="-4,20 0,14 4,20" />
                <polyline points="-4,26 0,20 4,26" />
                <polyline points="-4,32 0,26 4,32" />
              </g>
              
              <polyline points="35,36 40,14 45,36" stroke="#2b3b6c" strokeWidth="1.5" fill="none" />
              <g stroke="#d4af37" strokeWidth="1.5" fill="none">
                <line x1="40" y1="14" x2="40" y2="32" />
                <polyline points="36,20 40,14 44,20" />
                <polyline points="36,26 40,20 44,26" />
                <polyline points="36,32 40,26 44,32" />
              </g>
              
              <polyline points="75,36 80,14 85,36" stroke="#2b3b6c" strokeWidth="1.5" fill="none" />
              <g stroke="#d4af37" strokeWidth="1.5" fill="none">
                <line x1="80" y1="14" x2="80" y2="32" />
                <polyline points="76,20 80,14 84,20" />
                <polyline points="76,26 80,20 84,26" />
                <polyline points="76,32 80,26 84,32" />
              </g>
              
              <polyline points="115,36 120,14 125,36" stroke="#2b3b6c" strokeWidth="1.5" fill="none" />
              <g stroke="#d4af37" strokeWidth="1.5" fill="none">
                <line x1="120" y1="14" x2="120" y2="32" />
                <polyline points="116,20 120,14 124,20" />
                <polyline points="116,26 120,20 124,26" />
                <polyline points="116,32 120,26 124,32" />
              </g>
            </pattern>
          </defs>
          <rect width="100%" height="80" fill="url(#asiri)" />
        </svg>
      </div>
    </div>
  );
}