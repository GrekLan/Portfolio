import type { SVGProps } from "react";
import type { HobbyIcon } from "@/data/content";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Base({ size = 20, children, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable={false}
      {...rest}
    >
      {children}
    </svg>
  );
}

export const SoundOnIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M4 9v6h4l5 4V5L8 9H4z" />
    <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
  </Base>
);

export const SoundOffIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M4 9v6h4l5 4V5L8 9H4z" />
    <path d="M17 9l5 6M22 9l-5 6" />
  </Base>
);

export const ArrowDownIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 5v14m0 0-5-5m5 5 5-5" />
  </Base>
);

export const CommandIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M9 6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6z" />
  </Base>
);

export const DiceIcon = (p: IconProps) => (
  <Base {...p}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="3.5" />
    <circle cx="8.5" cy="8.5" r="1.2" fill="currentColor" />
    <circle cx="15.5" cy="15.5" r="1.2" fill="currentColor" />
    <circle cx="12" cy="12" r="1.2" fill="currentColor" />
  </Base>
);

export const ArrowUpRightIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M7 17 17 7M8 7h9v9" />
  </Base>
);

export const DownloadIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 20h14" />
  </Base>
);

export const CloseIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Base>
);

export const MailIcon = (p: IconProps) => (
  <Base {...p}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m4 7 8 6 8-6" />
  </Base>
);

export const LinkedInIcon = (p: IconProps) => (
  <Base {...p}>
    <rect x="3" y="3" width="18" height="18" rx="3" />
    <path d="M8 10v7M8 7v.01M12 17v-7M12 13a3 3 0 0 1 6 0v4" />
  </Base>
);

export const CodeforcesIcon = (p: IconProps) => (
  <Base {...p}>
    <rect x="3.5" y="10" width="4" height="10" rx="1" />
    <rect x="10" y="4" width="4" height="16" rx="1" />
    <rect x="16.5" y="8" width="4" height="12" rx="1" />
  </Base>
);

export const LeetCodeIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M14 4 7 11a2.5 2.5 0 0 0 0 3.5l3.5 3.5a2.5 2.5 0 0 0 3.5 0l2-2" />
    <path d="M10 12.75h9" />
  </Base>
);

export const MenuIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M4 7h16M4 12h16M4 17h10" />
  </Base>
);

const hobbyPaths: Record<HobbyIcon, JSX.Element> = {
  badminton: (
    <>
      <path d="M12 21v-6" />
      <path d="M8.5 15h7l2-10.5L12 3 6.5 4.5 8.5 15z" />
      <path d="M10 15 9 5M14 15l1-10" />
    </>
  ),
  cricket: (
    <>
      <path d="M4 20 15 9" />
      <path d="M13 7l4 4 3.5-3.5a2 2 0 0 0 0-2.8l-1.2-1.2a2 2 0 0 0-2.8 0L13 7z" />
      <circle cx="6.5" cy="7" r="2.5" />
    </>
  ),
  chess: (
    <>
      <circle cx="12" cy="6" r="2.5" />
      <path d="M9.5 10h5l1 6h-7l1-6zM7 20h10M8 16.5h8l1 3.5H7l1-3.5z" />
    </>
  ),
  calisthenics: (
    <>
      <path d="M3 4h18" />
      <path d="M8 4v3a4 4 0 0 0 8 0V4" />
      <circle cx="12" cy="11" r="1.8" />
      <path d="M12 13v4M9.5 21l2.5-4 2.5 4" />
    </>
  ),
  learning: (
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15z" />
      <path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20M9 8h7M9 11.5h5" />
    </>
  ),
};

export function HobbyGlyph({ icon, ...p }: IconProps & { icon: HobbyIcon }) {
  return <Base {...p}>{hobbyPaths[icon]}</Base>;
}
