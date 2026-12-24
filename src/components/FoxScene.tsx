/**
 * The site's one illustration: a resting fox in its den, with the fee stream running in from a
 * swap. Decorative, so it is hidden from assistive technology.
 */
export function FoxScene() {
  return (
    <svg className="fox-scene" viewBox="0 0 640 522" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#090714" />
          <stop offset="1" stopColor="#1C1140" />
        </linearGradient>
        <radialGradient id="lamp" cx=".5" cy=".62" r=".55">
          <stop offset="0" stopColor="#F6A35B" stopOpacity=".5" />
          <stop offset=".55" stopColor="#B4507A" stopOpacity=".2" />
          <stop offset="1" stopColor="#7132F5" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="fur" x1="0" y1="0" x2=".3" y2="1">
          <stop offset="0" stopColor="#F79A4B" />
          <stop offset="1" stopColor="#D9642B" />
        </linearGradient>
        <linearGradient id="tail" x1="1" y1="0" x2="0" y2=".4">
          <stop offset="0" stopColor="#C9561F" />
          <stop offset="1" stopColor="#F08A3C" />
        </linearGradient>
        <linearGradient id="stream" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7132F5" />
          <stop offset="1" stopColor="#22D3EE" />
        </linearGradient>
        <clipPath id="den"><path d="M96 520V330C96 196 196 96 320 96s224 100 224 234v190Z" /></clipPath>
      </defs>

      {/* den wall */}
      <path d="M44 520V330C44 162 168 44 320 44s276 118 276 286v190Z" fill="#1B1338" />
      <path d="M96 520V330C96 196 196 96 320 96s224 100 224 234v190Z" fill="url(#sky)" />

      <g clipPath="url(#den)">
        <rect x="96" y="96" width="448" height="430" fill="url(#lamp)" />
        <g fill="#C4B5FD">
          <circle cx="196" cy="214" r="2.5" /><circle cx="262" cy="160" r="2" /><circle cx="352" cy="146" r="3" />
          <circle cx="436" cy="196" r="2" /><circle cx="482" cy="262" r="2.5" /><circle cx="300" cy="222" r="2" />
        </g>
        {/* bedding */}
        <path d="M60 470c70-46 150-34 260-34s200-10 270 40v90H60Z" fill="#33205F" />
        <path d="M60 500c90-34 170-26 270-26s190-2 260 26v70H60Z" fill="#442B7D" />
      </g>

      {/* fox: body, tail, head */}
      <path d="M188 452c-14-92 62-164 164-164 98 0 154 66 150 134-3 44-44 68-100 68H258c-40 0-65-12-70-38Z" fill="url(#fur)" />
      <path d="M420 316c34 22 52 58 46 98-4 26-22 44-48 54" fill="none" stroke="#B94C1A" strokeWidth="6" strokeLinecap="round" opacity=".45" />
      <path d="M500 402c26 66-34 112-128 114-66 2-128-6-164-30-14-10-8-30 10-30 50 4 96-2 134-14 58-18 92-60 148-40Z" fill="url(#tail)" />
      <path d="M208 486c-14-10-8-30 10-30 22 2 44 2 64-1-8 14-4 34 12 54-34-3-64-10-86-23Z" fill="#FFF1E0" />

      <g transform="rotate(-9 240 392)">
        <path d="M170 344c-10-34-10-62-2-84 24 8 46 26 60 52Z" fill="#D9642B" />
        <path d="M306 344c10-34 10-62 2-84-24 8-46 26-60 52Z" fill="#D9642B" />
        <path d="M178 330c-6-20-6-36-2-50 14 8 26 20 34 36Z" fill="#4A2030" />
        <path d="M298 330c6-20 6-36 2-50-14 8-26 20-34 36Z" fill="#4A2030" />
        <path d="M238 300c50 0 86 28 90 66 2 24-22 36-44 50-18 12-28 36-46 36s-28-24-46-36c-22-14-46-26-44-50 4-38 40-66 90-66Z" fill="url(#fur)" />
        <path d="M328 366c2 24-22 36-44 50-18 12-28 36-46 36s-28-24-46-36c-22-14-46-26-44-50 26-4 60 6 76 34 6 10 22 10 28 0 16-28 50-38 76-34Z" fill="#FFF1E0" />
        <path d="M182 372c8 9 24 9 32 0M262 372c8 9 24 9 32 0" fill="none" stroke="#2A1220" strokeWidth="5" strokeLinecap="round" />
        <path d="M226 434c0-7 24-7 24 0 0 8-8 14-12 14s-12-6-12-14Z" fill="#2A1220" />
      </g>

      {/* fee stream into the den */}
      <path d="M0 96c90-10 120 60 206 58s110-52 176-18 70 96 40 146" fill="none" stroke="url(#stream)" strokeWidth="5" strokeLinecap="round" />
      <g fill="#22D3EE">
        <circle cx="206" cy="154" r="8" /><circle cx="382" cy="136" r="8" /><circle cx="422" cy="282" r="11" />
      </g>
    </svg>
  );
}

/** Fox-head mark used in the header, the favicon and the share card. */
export function Mark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path d="M3 4l9 5h8l9-5-1 14-12 11L4 18Z" fill="#7132F5" />
      <path d="M4 18l7-1 5 6 5-6 7 1-12 11Z" fill="#F4F1FF" />
      <path d="M13.4 24.2h5.2L16 28.6Z" fill="#22D3EE" />
    </svg>
  );
}
