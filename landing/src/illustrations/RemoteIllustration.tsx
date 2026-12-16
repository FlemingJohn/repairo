type RemoteButton = {
  label: string;
  x: number;
  y: number;
  width: number;
  isPower: boolean;
};

const remoteButtons: RemoteButton[] = [
  { label: "POWER", x: 92, y: 106, width: 44, isPower: true },
  { label: "MODE", x: 24, y: 140, width: 36, isPower: false },
  { label: "FAN", x: 66, y: 140, width: 36, isPower: false },
  { label: "SWING", x: 108, y: 140, width: 36, isPower: false },
  { label: "TIMER", x: 24, y: 268, width: 36, isPower: false },
  { label: "SLEEP", x: 66, y: 268, width: 36, isPower: false },
  { label: "TURBO", x: 108, y: 268, width: 36, isPower: false },
];

type RemoteIllustrationProps = {
  highlightedButton: string | null;
};

export function RemoteIllustration({ highlightedButton }: RemoteIllustrationProps) {
  const highlighted = remoteButtons.find((button) => button.label === highlightedButton);

  return (
    <svg viewBox="0 0 168 330" role="img" aria-label="Air conditioner remote control" className="illustration">
      <rect x="8" y="8" width="152" height="314" rx="40" fill="#f6f8f7" stroke="#cdd6d0" strokeWidth="1.5" />

      <rect x="26" y="30" width="116" height="62" rx="10" fill="#dfe8e2" stroke="#c4d0c8" strokeWidth="1.2" />
      <text x="96" y="74" textAnchor="middle" className="remote-screen-number">
        24°
      </text>
      <g stroke="#2d6a4f" strokeWidth="1.6" strokeLinecap="round">
        <path d="M46 48 V68" />
        <path d="M37 53 L55 63" />
        <path d="M37 63 L55 53" />
      </g>

      {remoteButtons.map((button) => (
        <g key={button.label}>
          <rect
            x={button.x}
            y={button.y}
            width={button.width}
            height="20"
            rx="10"
            fill={button.isPower ? "#d9534f" : "#dde4e0"}
          />
          <text x={button.x + button.width / 2} y={button.y + 33} textAnchor="middle" className="remote-button-label">
            {button.label}
          </text>
        </g>
      ))}

      <circle cx="84" cy="212" r="38" fill="#dde4e0" />
      <path d="M84 186 L94 198 H74 Z" fill="#7c8b83" />
      <path d="M84 238 L94 226 H74 Z" fill="#7c8b83" />
      <text x="84" y="216" textAnchor="middle" className="remote-button-label">
        TEMP
      </text>

      {highlighted !== undefined && (
        <g>
          <rect
            x={highlighted.x - 6}
            y={highlighted.y - 6}
            width={highlighted.width + 12}
            height="44"
            rx="8"
            fill="none"
            stroke="#ffb020"
            strokeWidth="3"
          />
          <rect x={highlighted.x - 6} y={highlighted.y - 26} width="48" height="18" rx="4" fill="#ffb020" />
          <text x={highlighted.x + 2} y={highlighted.y - 13} className="illustration-label">
            {highlighted.label}
          </text>
        </g>
      )}
    </svg>
  );
}
