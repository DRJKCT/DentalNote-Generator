import React, { useMemo } from 'react';
import './AsclepiusBackdrop.css';

interface WispConfig {
  id: number;
  style: React.CSSProperties & Record<string, string>;
}

function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function AsclepiusBackdrop() {
  const wisps = useMemo<WispConfig[]>(() => {
    const COUNT = 28;
    const list: WispConfig[] = [];

    for (let i = 0; i < COUNT; i++) {
      const t = i / (COUNT - 1);
      const spread = 8 + 32 * t;
      const angle = (hash(i + 0.37) - 0.5) * 2 * spread;

      list.push({
        id: i,
        style: {
          '--angle': `${angle.toFixed(2)}deg`,
          '--len': `${(24 + 56 * hash(i * 2.3 + 0.9)).toFixed(1)}%`,
          '--rise': `${(-30 + 60 * hash(i * 4.1 + 2)).toFixed(1)}px`,
          '--start': `${(-110 + 220 * hash(i * 6.3 + 5.1)).toFixed(0)}px`,
          '--thick': `${(10 + 34 * hash(i * 3.1 + 2)).toFixed(0)}px`,
          '--blur': `${(8 + 18 * hash(i * 1.9 + 3.4)).toFixed(1)}px`,
          '--op': (0.14 + 0.36 * hash(i * 5.7 + 1.3)).toFixed(3),
          '--dur': `${(13 + 16 * hash(i * 1.7 + 3)).toFixed(1)}s`,
          '--delay': `${(-i * 0.71).toFixed(2)}s`,
        },
      });
    }

    return list;
  }, []);

  return (
    <div className="asclepius-visual-layer" aria-hidden="true">
      <div className="asclepius-nebula">
        <span className="asclepius-bloom bloom-1" />
        <span className="asclepius-bloom bloom-2" />
      </div>

      <div className="asclepius-stage">
        <svg className="asclepius-svg" viewBox="0 0 360 420" fill="none">
          <defs>
            <radialGradient id="staffAura" cx="42%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#3DDC97" stopOpacity="0.28" />
              <stop offset="50%" stopColor="#2DD4BF" stopOpacity="0.09" />
              <stop offset="100%" stopColor="#3DDC97" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="waveFade" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3DDC97" stopOpacity="0.02" />
              <stop offset="28%" stopColor="#3DDC97" stopOpacity="0.45" />
              <stop offset="68%" stopColor="#2DD4BF" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#3DDC97" stopOpacity="0" />
            </linearGradient>
            <filter id="waveCloudBlur" x="-20%" y="-30%" width="150%" height="160%">
              <feGaussianBlur stdDeviation="4.5" />
            </filter>
            <filter id="staffGlow" x="-30%" y="-15%" width="160%" height="130%">
              <feGaussianBlur stdDeviation="2.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Ambient emerald aura behind the staff */}
          <ellipse cx="148" cy="210" rx="135" ry="175" fill="url(#staffAura)" />

          {/* Softened background waveforms coalescing into mist */}
          <g className="wave-cloud-soft" filter="url(#waveCloudBlur)">
            <path d="M 90 138 C 145 110, 210 168, 285 130 C 315 115, 338 124, 358 118" stroke="url(#waveFade)" strokeWidth="6" />
            <path d="M 85 208 C 150 242, 215 178, 290 214 C 320 228, 340 218, 360 224" stroke="url(#waveFade)" strokeWidth="7" />
            <path d="M 96 278 C 155 248, 218 308, 296 266 C 325 250, 344 260, 360 256" stroke="url(#waveFade)" strokeWidth="5.5" />
          </g>

          {/* Crisp harmonic waveform ribbons flowing off the staff */}
          <g className="wave-ribbons">
            <path className="wave-line w1" d="M 78 112 C 132 82, 186 144, 248 112 C 292 90, 326 116, 358 104" />
            <path className="wave-line w2" d="M 74 152 C 138 184, 194 122, 258 154 C 304 176, 332 146, 360 156" />
            <path className="wave-line w3" d="M 72 204 C 134 170, 198 238, 264 200 C 308 176, 334 206, 360 198" />
            <path className="wave-line w4" d="M 76 254 C 140 288, 200 224, 266 258 C 310 280, 334 252, 360 262" />
            <path className="wave-line w5" d="M 86 300 C 144 270, 202 328, 268 294 C 310 274, 336 294, 360 288" />
          </g>

          {/* Subtle orbital halo rings around the staff finial */}
          <ellipse className="staff-halo" cx="140" cy="70" rx="48" ry="12" />
          <ellipse className="staff-halo staff-halo-2" cx="140" cy="210" rx="58" ry="15" />

          {/* Back coils of the serpent (pass behind the rod) */}
          <g className="serpent-back">
            <path d="M 162 344 C 154 328, 126 322, 114 304" />
            <path d="M 172 252 C 170 230, 108 220, 108 198" />
            <path d="M 170 144 C 168 124, 114 114, 116 96" />
          </g>

          {/* Staff of Asclepius central rod & finial */}
          <g className="staff-rod" filter="url(#staffGlow)">
            <line x1="140" y1="54" x2="140" y2="372" />
            <circle cx="140" cy="46" r="6.5" />
            <circle cx="140" cy="46" r="12" className="staff-finial-ring" />
          </g>

          {/* Front coils + head of the serpent (pass in front of the rod) */}
          <g className="serpent-front" filter="url(#staffGlow)">
            <path d="M 114 304 C 102 286, 174 274, 172 252" />
            <path d="M 108 198 C 108 176, 172 166, 170 144" />
            <path d="M 116 96 C 118 82, 146 78, 152 67 C 148 59, 134 60, 126 68 C 122 72, 126 76, 134 76" />
            <circle cx="139" cy="66.5" r="1.4" fill="#3DDC97" stroke="none" />
          </g>
        </svg>

        {/* Gaseous plume wisps streaming out of the waveforms into a soft cloud */}
        <div className="asclepius-plume">
          {wisps.map((w) => (
            <span key={w.id} className="asclepius-wisp" style={w.style} />
          ))}
        </div>
      </div>
    </div>
  );
}