import React from "react";

/**
 * Editorial monochrome basalt / mineral sculptural shapes inspired by raw stone.
 * Pure CSS/SVG — zero external photos, zero brand assets.
 */
export function HeroMineralFlanks() {
  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-[210px] sm:top-[185px] bottom-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Subtle ember atmospheric glow behind preview */}
      <div
        className="absolute left-1/2 -translate-x-1/2 top-16 w-[620px] h-[260px] rounded-full blur-[120px] opacity-20"
        style={{
          background:
            "radial-gradient(ellipse at center, #FF5A1F 0%, #E29547 38%, transparent 72%)",
        }}
      />

      {/* Left basalt monolith */}
      <svg
        viewBox="0 0 380 520"
        className="hidden lg:block absolute -left-16 bottom-6 w-[300px] xl:w-[360px] opacity-90"
      >
        <defs>
          <linearGradient id="basaltLeftA" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3B3936" />
            <stop offset="35%" stopColor="#1B1A18" />
            <stop offset="100%" stopColor="#080808" />
          </linearGradient>
          <linearGradient id="basaltLeftRim" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FF5A1F" stopOpacity="0.45" />
            <stop offset="40%" stopColor="#8A7B6D" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#141414" stopOpacity="0" />
          </linearGradient>
          <filter id="stoneGrainL">
            <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" result="noise" />
            <feColorMatrix type="saturate" values="0" />
            <feBlend in="SourceGraphic" in2="noise" mode="multiply" />
          </filter>
        </defs>
        <path
          d="M-10 520 L-10 120 L48 92 L95 148 L138 118 L182 175 L220 265 L278 360 L330 520 Z"
          fill="url(#basaltLeftA)"
          filter="url(#stoneGrainL)"
        />
        <path
          d="M48 92 L95 148 L138 118 L182 175 L154 240 L102 225 L62 170 Z"
          fill="url(#basaltLeftRim)"
          opacity="0.55"
        />
        <path
          d="M95 148 L138 118 L182 175 L220 265 L205 330 L142 290 L102 225 Z"
          fill="#0D0D0D"
          opacity="0.65"
        />
      </svg>

      {/* Right basalt monolith */}
      <svg
        viewBox="0 0 380 520"
        className="hidden lg:block absolute -right-16 bottom-10 w-[310px] xl:w-[375px] opacity-90"
      >
        <defs>
          <linearGradient id="basaltRightA" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#4A4540" />
            <stop offset="40%" stopColor="#1D1C1A" />
            <stop offset="100%" stopColor="#070707" />
          </linearGradient>
          <linearGradient id="basaltRightRim" x1="0%" y1="0%" x2="100%" y2="85%">
            <stop offset="0%" stopColor="#FF5A1F" stopOpacity="0.48" />
            <stop offset="42%" stopColor="#A68A72" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#0E0E0E" stopOpacity="0" />
          </linearGradient>
          <filter id="stoneGrainR">
            <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="3" result="noise" />
            <feColorMatrix type="saturate" values="0" />
            <feBlend in="SourceGraphic" in2="noise" mode="multiply" />
          </filter>
        </defs>
        <path
          d="M390 520 L390 80 L315 58 L268 132 L212 158 L168 242 L120 355 L58 520 Z"
          fill="url(#basaltRightA)"
          filter="url(#stoneGrainR)"
        />
        <path
          d="M315 58 L268 132 L212 158 L242 232 L308 214 L344 138 Z"
          fill="url(#basaltRightRim)"
          opacity="0.6"
        />
        <path
          d="M268 132 L212 158 L168 242 L198 310 L262 276 L242 232 Z"
          fill="#0B0B0B"
          opacity="0.65"
        />
      </svg>
    </div>
  );
}

/**
 * Abstract ember-amber translucent orb inspired by moodboard visual 2 (left).
 */
export function EmberOrbBackdrop({ className = "" }: { className?: string }) {
  return (
    <div
      className={`relative overflow-hidden flex items-center justify-center ${className}`}
      style={{
        background:
          "radial-gradient(circle at 50% 48%, rgba(255,148,74,0.22) 0%, rgba(255,90,31,0.08) 38%, rgba(5,5,5,0.92) 72%)",
      }}
      aria-hidden="true"
    >
      <div
        className="w-56 h-56 rounded-full opacity-90"
        style={{
          background:
            "radial-gradient(circle at 46% 32%, rgba(255,235,205,0.92) 0%, rgba(255,148,72,0.72) 24%, rgba(215,74,24,0.48) 48%, rgba(30,12,6,0.18) 76%, transparent 100%)",
          boxShadow:
            "inset 0 0 42px rgba(255,200,150,0.45), 0 0 90px rgba(255,90,31,0.28)",
          filter: "blur(1.5px)",
        }}
      />
      <div
        className="absolute w-32 h-32 rounded-full mix-blend-screen opacity-55"
        style={{
          transform: "translate(18px, 14px) rotate(24deg)",
          background:
            "radial-gradient(ellipse at center, rgba(255,220,180,0.85) 0%, rgba(255,90,31,0.3) 55%, transparent 78%)",
          filter: "blur(6px)",
        }}
      />
    </div>
  );
}

/**
 * Raw mineral monolith backdrop inspired by moodboard visual 3 (left).
 */
export function BasaltPeakBackdrop({ className = "" }: { className?: string }) {
  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{
        background:
          "linear-gradient(180deg, #989690 0%, #7C7973 56%, #4E4B47 100%)",
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 480 480" className="absolute inset-0 w-full h-full object-cover">
        <defs>
          <linearGradient id="peakMain" x1="25%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stopColor="#2A2826" />
            <stop offset="50%" stopColor="#171615" />
            <stop offset="100%" stopColor="#090908" />
          </linearGradient>
          <linearGradient id="peakSun" x1="0%" y1="0%" x2="100%" y2="70%">
            <stop offset="0%" stopColor="#B86B43" stopOpacity="0.45" />
            <stop offset="45%" stopColor="#4F463F" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#0E0D0C" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M28 480 L76 318 L112 204 L132 108 L156 122 L176 218 L208 190 L248 94 L276 52 L308 124 L352 178 L398 294 L444 480 Z"
          fill="url(#peakMain)"
        />
        <path
          d="M276 52 L308 124 L352 178 L314 252 L254 202 L248 94 Z"
          fill="url(#peakSun)"
        />
        <path
          d="M132 108 L156 122 L176 218 L138 286 L108 242 Z"
          fill="#2F2B28"
          opacity="0.7"
        />
        <path
          d="M208 190 L254 202 L288 320 L214 398 L168 332 Z"
          fill="#0B0B0A"
          opacity="0.7"
        />
      </svg>
    </div>
  );
}
