type AirConditionerIllustrationProps = {
  displayText: string;
  showOpenCover: boolean;
  highlightLabel: string | null;
};

export function AirConditionerIllustration({ displayText, showOpenCover, highlightLabel }: AirConditionerIllustrationProps) {
  return (
    <svg viewBox="0 0 320 150" role="img" aria-label="Air conditioner indoor unit" className="illustration">
      <defs>
        <pattern id="filter-mesh" width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M0 0L6 6M6 0L0 6" stroke="#b8c4bd" strokeWidth="0.8" />
        </pattern>
        <linearGradient id="unit-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#edf1ee" />
        </linearGradient>
      </defs>

      {showOpenCover && (
        <g>
          <path d="M22 44 L298 44 L284 8 L36 8 Z" fill="#f7f9f8" stroke="#cdd6d0" strokeWidth="1.5" />
          <path d="M60 20 H260" stroke="#dbe2dd" strokeWidth="1.5" />
        </g>
      )}

      <rect x="16" y="40" width="288" height="78" rx="18" fill="url(#unit-body)" stroke="#cdd6d0" strokeWidth="1.5" />

      {showOpenCover ? (
        <g>
          <rect x="40" y="52" width="104" height="44" rx="5" fill="url(#filter-mesh)" stroke="#aebbb3" strokeWidth="1.2" />
          <rect x="150" y="52" width="104" height="44" rx="5" fill="url(#filter-mesh)" stroke="#aebbb3" strokeWidth="1.2" />
          <rect x="84" y="90" width="16" height="6" rx="2" fill="#aebbb3" />
          <rect x="194" y="90" width="16" height="6" rx="2" fill="#aebbb3" />
        </g>
      ) : (
        <g stroke="#e1e7e3" strokeWidth="1.5">
          <path d="M40 58 H230" />
          <path d="M40 68 H230" />
          <path d="M40 78 H230" />
        </g>
      )}

      <rect x="258" y="56" width="34" height="20" rx="4" fill="#17201c" />
      <text x="275" y="71" textAnchor="middle" className="illustration-display">
        {displayText}
      </text>

      <rect x="36" y="104" width="248" height="8" rx="4" fill="#26302b" />
      <path d="M44 108 H276" stroke="#3b4741" strokeWidth="1" />

      {highlightLabel !== null && (
        <g className="illustration-highlight">
          <rect className="illustration-highlight-box" x="34" y="46" width="226" height="56" rx="8" fill="none" stroke="#ffb020" strokeWidth="3" pathLength="100" />
          <g className="illustration-highlight-tag">
            <rect x="34" y="28" width={highlightLabel.length * 7.2 + 16} height="18" rx="4" fill="#ffb020" />
            <text x="42" y="41" className="illustration-label">
              {highlightLabel}
            </text>
          </g>
        </g>
      )}
    </svg>
  );
}
