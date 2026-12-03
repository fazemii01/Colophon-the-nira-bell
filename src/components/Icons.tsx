interface IconProps {
  size?: number;
}

export function PlayIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M5.5 4L15.5 10L5.5 16V4Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

export function PauseIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M6.5 4.5V15.5M13.5 4.5V15.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function SoundOnIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M3.5 7.5H6.8L11.2 4V16L6.8 12.5H3.5V7.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M14.2 7.2C15.5 8.5 15.5 11.5 14.2 12.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M16.6 5.2C18.8 7.7 18.8 12.3 16.6 14.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function SoundOffIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M3.5 7.5H6.8L11.2 4V16L6.8 12.5H3.5V7.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M14.2 7.5L18 12.5M18 7.5L14.2 12.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function WaveMotionIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M2.5 11.5C4.5 8.5 6.5 8.5 8.5 11.5C10.5 14.5 12.5 14.5 14.5 11.5C15.7 9.7 16.7 9.3 17.8 9.8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M2.5 7.2C4.5 4.6 6.5 4.6 8.5 7.2C10.5 9.8 12.5 9.8 14.5 7.2"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}

export function BellIcon({ size = 17 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M10 3C7.2 3 5.4 5.2 5.2 8.8L4 14.5H16L14.8 8.8C14.6 5.2 12.8 3 10 3Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M8.3 14.8C8.6 16.1 9.2 16.8 10 16.8C10.8 16.8 11.4 16.1 11.7 14.8" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function ChapterListIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M3.5 5.5H16.5M3.5 10H13.5M3.5 14.5H16.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function CloseIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M5 5L15 15M15 5L5 15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function GitHubIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M10 1.667a8.333 8.333 0 0 0-2.634 16.24c.417.076.57-.18.57-.401 0-.198-.008-.855-.011-1.551-2.32.504-2.81-.984-2.81-.984-.38-.963-.926-1.22-.926-1.22-.757-.517.057-.507.057-.507.837.059 1.278.86 1.278.86.744 1.274 1.951.906 2.426.693.076-.539.291-.906.53-1.115-1.852-.21-3.8-.926-3.8-4.122 0-.91.326-1.654.86-2.238-.086-.21-.372-1.059.082-2.207 0 0 .701-.224 2.295.855a7.98 7.98 0 0 1 2.088-.281c.708.003 1.422.096 2.088.281 1.594-1.079 2.293-.855 2.293-.855.455 1.148.169 1.997.083 2.207.535.584.859 1.328.859 2.238 0 3.204-1.951 3.909-3.809 4.115.3.258.566.766.566 1.544 0 1.115-.01 2.014-.01 2.288 0 .223.151.482.574.4A8.334 8.334 0 0 0 10 1.667Z"
      />
    </svg>
  );
}
