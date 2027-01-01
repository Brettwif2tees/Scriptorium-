interface ScriptoriumMarkProps {
  className?: string;
}

export function ScriptoriumMark({ className = "h-8 w-8" }: ScriptoriumMarkProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient
          id="sm-scroll-face"
          x1="16"
          y1="12"
          x2="46"
          y2="52"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#EFE2C7" />
          <stop offset="45%" stopColor="#F7EEDC" />
          <stop offset="100%" stopColor="#DEC8A0" />
        </linearGradient>
        <linearGradient id="sm-scroll-roll" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#B99E74" />
          <stop offset="45%" stopColor="#E6D2AE" />
          <stop offset="100%" stopColor="#9A7E54" />
        </linearGradient>
        <linearGradient
          id="sm-feather-grad"
          x1="53"
          y1="8"
          x2="31"
          y2="35"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#F5EBDC" />
          <stop offset="60%" stopColor="#E0CCA7" />
          <stop offset="100%" stopColor="#B99E76" />
        </linearGradient>
      </defs>

      {/* Tilted deckled parchment scroll */}
      <g transform="rotate(-3 31 32)">
        {/* Subtle drop shadow behind scroll */}
        <path
          d="M16.5 16.5C15.5 21 16.8 25 15.6 29.5C14.8 32.5 16.2 37.5 15.2 42C14.7 44.5 16 48 16.2 50L46.5 49.5C47.5 45.5 46.2 40.5 47.4 36C48 33 46.6 27.5 47.6 22C48 19.5 47 16.8 46.8 15Z"
          fill="#6B5233"
          opacity="0.18"
          transform="translate(1.5 2)"
        />

        {/* Worn parchment body with a small aged nick on the right edge */}
        <path
          d="M15.6 15.2C14.8 20.5 16.2 25.5 14.8 30.2C14.1 32.8 15.8 38.2 14.6 43C14.2 45 15.3 47.8 15.6 49.6L46.2 49.1C47.1 45 46 40.5 47 36.2L44.8 34.9L47.3 33.4C47.6 29 46.3 25 47.2 20.8C47.6 18.8 46.8 16.5 46.4 14.5Z"
          fill="url(#sm-scroll-face)"
          stroke="#2B1F16"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />

        {/* Subtle aged parchment mottling */}
        <ellipse cx="19" cy="44" rx="4.5" ry="3.5" fill="#C4A87B" opacity="0.28" />
        <ellipse cx="43" cy="20" rx="5" ry="4" fill="#C4A87B" opacity="0.24" />

        {/* Top rolled cylinder with rustic end-cap */}
        <path
          d="M11.8 10.8C13.8 10 44.2 9.8 48.6 10.7C50.9 11.1 51.1 16.2 48.6 16.7C44.2 17.5 13.8 17.4 11.8 16.5C9.6 15.5 9.6 11.8 11.8 10.8Z"
          fill="url(#sm-scroll-roll)"
          stroke="#2B1F16"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path d="M12.2 11C14 12.2 14 15.2 12 16.4" stroke="#2B1F16" strokeWidth="1.35" />
        <path
          d="M20 13.5L36 13.4M40 14.6L45 14.5"
          stroke="#6E5332"
          strokeWidth="0.95"
          strokeLinecap="round"
          opacity="0.65"
        />

        {/* Bottom rolled cylinder */}
        <path
          d="M12 47.2C14 46.4 44.2 46.4 48.6 47.1C50.9 47.5 51.1 52.5 48.6 53.1C44.2 53.9 14 53.8 12 52.9C9.8 51.9 9.8 48.2 12 47.2Z"
          fill="url(#sm-scroll-roll)"
          stroke="#2B1F16"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path d="M48.1 47.3C46.2 48.5 46.2 51.6 48.1 52.8" stroke="#2B1F16" strokeWidth="1.35" />
        <path
          d="M18 50L31 49.9M35 51L43 50.8"
          stroke="#6E5332"
          strokeWidth="0.95"
          strokeLinecap="round"
          opacity="0.65"
        />

        {/* Subtle woodcut hatching under top roll */}
        <path
          d="M17.5 18L19 19.5M20.5 18L22 19.5M23.5 18L25 19.5M26.5 18L28 19.5M29.5 18L31 19.5M32.5 18L34 19.5M35.5 18L37 19.5M38.5 18L40 19.5M41.5 18L43 19.5"
          stroke="#8C6D46"
          strokeWidth="0.85"
          opacity="0.48"
        />

        {/* Faint hand-ruled ink lines */}
        <path
          d="M19.5 23.6C25 23.3 33 23.8 41 23.4"
          stroke="#B69B73"
          strokeWidth="1"
          strokeLinecap="round"
          opacity="0.72"
        />
        <path
          d="M19.5 32.8C27 33.1 35 32.5 42.5 32.9"
          stroke="#B69B73"
          strokeWidth="1"
          strokeLinecap="round"
          opacity="0.72"
        />
        <path
          d="M19.5 42.1C24 41.8 29 42.3 36.5 41.9"
          stroke="#B69B73"
          strokeWidth="1"
          strokeLinecap="round"
          opacity="0.65"
        />

        {/* Hebrew Aleph (א) */}
        <text
          x="19.2"
          y="30.2"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontSize="14.5"
          fontWeight="700"
          fill="#7B291E"
        >
          א
        </text>

        {/* Hebrew Shin (ש) */}
        <text
          x="33.5"
          y="28.2"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontSize="10.2"
          fontWeight="700"
          fill="#4D3A27"
        >
          ש
        </text>

        {/* Greek Alpha (Α) */}
        <text
          x="19.5"
          y="43.5"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontSize="11.2"
          fontWeight="700"
          fill="#4D3A27"
        >
          Α
        </text>

        {/* Greek Omega (Ω) */}
        <text
          x="32.2"
          y="43.8"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontSize="12.2"
          fontWeight="700"
          fill="#7B291E"
        >
          Ω
        </text>
      </g>

      {/* Organic hand-inked feather quill sweeping diagonally across scroll */}
      <path
        d="M54.6 6.8C47.7 8.2 41.4 12.4 37.7 18.8L39.6 20.5L36.2 21.8C34.1 26.1 33 30.7 31.6 35L35 37C39.3 34.9 43.3 31.7 46.7 27L45 25.5L48.3 24.3C51.9 18.9 54.1 12.5 54.6 6.8Z"
        fill="url(#sm-feather-grad)"
        stroke="#2B1F16"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {/* Feather barbs */}
      <path
        d="M46.6 13.8L43.2 12.4M43.2 18.2L39.4 16.9M40.2 23.2L36.8 22M38.2 27.6L35 26.6M46.6 19.6L43.8 20.9M44.2 24.6L41.4 25.9M41.2 29.4L38.4 30.7"
        stroke="#59412A"
        strokeWidth="1.05"
        strokeLinecap="round"
      />
      {/* Curved central shaft down to ink-dipped nib */}
      <path
        d="M53.8 7.5C45.9 16.2 38.4 26.6 28.4 44.8"
        stroke="#2B1F16"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M28.2 44.9L26.7 47.5"
        stroke="#2B1F16"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <circle cx="26.4" cy="48.3" r="1.5" fill="#7B291E" />
    </svg>
  );
}
