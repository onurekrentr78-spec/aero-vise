/**
 * Gentle far-left breeze streamlines + refined architectural wind turbine.
 * - Light mode: zero glow/halo behind the propeller (crisp daylight silhouette).
 * - Dark mode: subtle soft atmospheric moonlight behind the hub.
 * - Mathematically centered 3-blade airfoil rotor around (140, 136).
 */
export function HeroBreezeStreams() {
  return (
    <svg
      viewBox="0 0 1440 520"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
      data-testid="hero-breeze-streams"
      className="pointer-events-none absolute inset-0 w-full h-full overflow-hidden"
    >
      <defs>
        <linearGradient id="breezeStreamGrad1" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="22%" stopColor="#e0f9ff" stopOpacity="0.48" />
          <stop offset="76%" stopColor="#ffffff" stopOpacity="0.62" />
          <stop offset="94%" stopColor="#cffafe" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="breezeStreamGrad2" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="26%" stopColor="#ffffff" stopOpacity="0.52" />
          <stop offset="78%" stopColor="#ecfeff" stopOpacity="0.68" />
          <stop offset="95%" stopColor="#ffffff" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="breezeStreamGrad3" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="24%" stopColor="#cffafe" stopOpacity="0.42" />
          <stop offset="76%" stopColor="#ffffff" stopOpacity="0.54" />
          <stop offset="95%" stopColor="#e0f9ff" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Subtle static guide tracks so the 3 wind corridors remain gently legible across the hero */}
      <path
        d="M -40 162 C 260 132, 560 176, 880 144 C 1070 125, 1190 128, 1480 112"
        stroke="url(#breezeStreamGrad1)"
        strokeOpacity="0.26"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M -40 232 C 290 258, 590 204, 910 212 C 1105 216, 1215 196, 1480 186"
        stroke="url(#breezeStreamGrad2)"
        strokeOpacity="0.3"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M -40 318 C 280 296, 580 338, 915 292 C 1100 268, 1220 264, 1480 256"
        stroke="url(#breezeStreamGrad3)"
        strokeOpacity="0.24"
        strokeWidth="1.15"
        strokeLinecap="round"
      />

      {/* Stream 1 (Upper blade sweep) — Phase 0s / 9s */}
      <path
        d="M -40 162 C 260 132, 560 176, 880 144 C 1070 125, 1190 128, 1480 112"
        stroke="url(#breezeStreamGrad1)"
        strokeWidth="2.4"
        strokeLinecap="round"
        data-testid="breeze-stream-1"
        className="aerovise-breeze-stream"
        style={{ animationDelay: '0s' }}
      />
      {/* Stream 2 (Hub centerline into rotor center) — Phase -3s / 9s */}
      <path
        d="M -40 232 C 290 258, 590 204, 910 212 C 1105 216, 1215 196, 1480 186"
        stroke="url(#breezeStreamGrad2)"
        strokeWidth="2.8"
        strokeLinecap="round"
        data-testid="breeze-stream-2"
        className="aerovise-breeze-stream"
        style={{ animationDelay: '-3s' }}
      />
      {/* Stream 3 (Lower blade sweep) — Phase -6s / 9s */}
      <path
        d="M -40 318 C 280 296, 580 338, 915 292 C 1100 268, 1220 264, 1480 256"
        stroke="url(#breezeStreamGrad3)"
        strokeWidth="2.2"
        strokeLinecap="round"
        data-testid="breeze-stream-3"
        className="aerovise-breeze-stream"
        style={{ animationDelay: '-6s' }}
      />
    </svg>
  );
}

export function WindTurbineIllustration() {
  return (
    <div
      className="relative flex flex-col items-center justify-end select-none pointer-events-none"
      data-testid="hero-wind-turbine"
    >
      <svg
        viewBox="0 0 280 410"
        fill="none"
        role="img"
        aria-label="AeroVise rüzgar türbini"
        className="w-[310px] sm:w-[370px] lg:w-[435px] h-auto"
      >
        <defs>
          {/* Cylindrical tower lighting */}
          <linearGradient id="avTowerGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="52%" stopColor="#eef7fb" />
            <stop offset="85%" stopColor="#cbe5f0" />
            <stop offset="100%" stopColor="#b2d6e6" />
          </linearGradient>

          {/* Tapered airfoil blade front/edge shading */}
          <linearGradient id="avBladeLit" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="68%" stopColor="#f2fafd" />
            <stop offset="100%" stopColor="#cce4ef" />
          </linearGradient>

          <linearGradient id="avNacelleGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#cfe5f0" />
          </linearGradient>

          {/* Soft glow ONLY rendered in dark mode */}
          <radialGradient id="avDarkHubGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.22" />
            <stop offset="65%" stopColor="#0ea5e9" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Dark-mode-only subtle glow behind rotor (hidden completely in light/bright mode) */}
        <circle
          cx="140"
          cy="136"
          r="98"
          fill="url(#avDarkHubGlow)"
          className="hidden dark:block"
        />

        {/* Subtle foundation shadow */}
        <ellipse cx="140" cy="392" rx="48" ry="6" fill="#0b4f6c" fillOpacity="0.16" />

        {/* Sleek tapered steel monopole tower */}
        <path
          d="M 135.2 142 L 144.8 142 L 151.2 389 L 128.8 389 Z"
          fill="url(#avTowerGrad)"
        />
        {/* Subtle tower segment joints */}
        <line x1="133.2" y1="226" x2="146.8" y2="226" stroke="#7fb3c8" strokeOpacity="0.28" strokeWidth="0.9" />
        <line x1="131.2" y1="308" x2="148.8" y2="308" stroke="#7fb3c8" strokeOpacity="0.28" strokeWidth="0.9" />

        {/* Clean concrete/steel base flange */}
        <rect x="123" y="385" width="34" height="7" rx="3.5" fill="#e6f4f9" />
        <rect x="126" y="382" width="28" height="4" rx="2" fill="#ffffff" />

        {/* Streamlined nacelle behind hub */}
        <path
          d="M 131 128 C 131 125.5 133.5 124 137 124 L 155 125.5 C 159 126 161 128.5 161 132 L 161 139 C 161 142 158.5 144 154.5 144 L 136 144 C 133 144 131 142 131 139 Z"
          fill="url(#avNacelleGrad)"
        />

        {/* Rotating 3-blade aerodynamic rotor centered precisely at (140, 136) */}
        <g className="aerovise-turbine-rotor">
          {[0, 120, 240].map((angle) => (
            <g key={angle} transform={`rotate(${angle} 140 136)`}>
              {/* Cylindrical root transition */}
              <path
                d="M 137.4 131 L 142.6 131 L 143.6 116 L 136.8 116 Z"
                fill="#e2f1f7"
              />
              {/* Sculpted aerodynamic airfoil blade */}
              <path
                d="M 136.8 117
                   C 134.8 96, 134.8 70, 136.6 42
                   C 137.4 30, 138.4 20, 139.4 15.5
                   C 139.8 13.8, 140.9 13.9, 141.2 15.6
                   C 142.5 27, 144.4 55, 145.6 82
                   C 146.2 98, 145.4 110, 143.6 117 Z"
                fill="url(#avBladeLit)"
              />
              {/* Fine leading-edge ridge line for crisp structure */}
              <path
                d="M 139.8 18 C 138.7 48, 138.4 82, 139.4 116"
                stroke="#ffffff"
                strokeOpacity="0.85"
                strokeWidth="0.9"
                strokeLinecap="round"
              />
            </g>
          ))}

          {/* Aerodynamic nose cone spinner */}
          <circle cx="140" cy="136" r="10" fill="#ffffff" />
          <circle cx="140" cy="136" r="9.5" stroke="#b9dce9" strokeWidth="1" />
          <circle cx="138.2" cy="134.2" r="3.4" fill="#d9f2f9" />
        </g>
      </svg>
    </div>
  );
}
