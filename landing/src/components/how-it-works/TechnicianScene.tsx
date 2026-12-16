export function TechnicianScene() {
  return (
    <div className="scene scene-technician">
      <svg viewBox="0 0 360 170" className="scene-route" role="img" aria-label="Technician van driving to the customer's home">
        <path d="M30 130 C 110 130, 120 40, 200 60 S 300 120, 320 60" className="scene-route-shadow" />
        <path d="M30 130 C 110 130, 120 40, 200 60 S 300 120, 320 60" className="scene-route-path" pathLength="100" />
        <g transform="translate(10 112)">
          <rect width="40" height="22" rx="5" fill="#102016" />
          <rect x="26" y="4" width="10" height="8" rx="2" fill="#b9eaa6" />
          <circle cx="10" cy="24" r="5" fill="#435a4b" />
          <circle cx="32" cy="24" r="5" fill="#435a4b" />
        </g>
        <g transform="translate(302 22)">
          <g className="scene-route-home">
            <path d="M0 18 L18 2 L36 18 V40 H0 Z" fill="#ffffff" stroke="#102016" strokeWidth="2" />
            <rect x="13" y="24" width="10" height="16" fill="#1f9d57" />
          </g>
        </g>
      </svg>
      <div className="scene-technician-card scene-appear scene-delay-1">
        <span className="scene-technician-avatar" aria-hidden="true">
          K
        </span>
        <span>
          <strong>Karthik · AC specialist</strong>
          <small>Arriving 10:15 · Ticket RP-1043</small>
        </span>
      </div>
      <div className="scene-part-tag scene-pop scene-delay-2">
        Carrying: temperature sensor
      </div>
    </div>
  );
}
