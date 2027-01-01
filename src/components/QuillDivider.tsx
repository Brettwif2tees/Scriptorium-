interface QuillDividerProps {
  className?: string;
}

export function QuillDivider({ className = "" }: QuillDividerProps) {
  return (
    <div
      aria-hidden="true"
      className={`flex justify-center text-[#786B5B] ${className}`.trim()}
    >
      <svg
        viewBox="0 0 38 44"
        fill="none"
        className="h-11 w-9 shrink-0"
      >
        <g transform="rotate(10 19 22)">
          {/* Slimmer feather body arching gracefully into a natural curled tip */}
          <path
            d="M17.3 30.8C14.3 27.1 13.6 21.5 14.9 15.6C16.2 9.6 20 4.8 25.4 3.4C27.8 2.8 29.9 3.6 30.7 5.2C28.1 5 25.8 5.9 24.1 8L26 7.8C24.2 10 22.8 12.6 22 15.7L23.5 15.1C22.1 18.4 21.1 21.3 20.5 24.2C19.8 27.3 18.7 29.5 17.3 30.8Z"
            stroke="currentColor"
            strokeWidth="1.15"
            strokeLinejoin="round"
            fill="currentColor"
            fillOpacity="0.1"
          />
          {/* Central rachis shaft with short exposed stem */}
          <path
            d="M16.7 34.8C16.9 32.8 17.1 31 17.4 28.8C18.2 22.4 19.4 15.8 21.4 10.7C23.2 6.4 26.2 4.3 30.1 4.7"
            stroke="currentColor"
            strokeWidth="1.15"
            strokeLinecap="round"
          />
          {/* Delicate woodcut barb strokes following the slimmer curled plume */}
          <path
            d="M16.6 25.2L14.9 24.4M16.5 20.8L14.7 19.8M17 16.2L15.4 15M18.2 11.7L17 10.2M20 7.9L19.1 6.3M19 24.4L20.3 23.6M19.8 19.8L21.2 19M21 15.2L22.3 14.6M22.6 11L23.9 10.5"
            stroke="currentColor"
            strokeWidth="0.7"
            strokeLinecap="round"
            opacity="0.7"
          />
          {/* Small tapered pointed writing nib */}
          <path
            d="M16.7 34.8L15.6 37.1L15.9 40.1L17.4 37.4Z"
            stroke="currentColor"
            strokeWidth="0.95"
            strokeLinejoin="round"
            fill="currentColor"
            fillOpacity="0.18"
          />
          {/* Tiny nib slit */}
          <path
            d="M16.4 37.1L15.9 39.8"
            stroke="currentColor"
            strokeWidth="0.65"
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  );
}
