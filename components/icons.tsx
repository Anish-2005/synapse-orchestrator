import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function svg({ strokeWidth = 1.8, ...props }: IconProps): IconProps {
  return {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    ...props,
  };
}

export function IconSearch(p: IconProps) {
  return <svg {...svg(p)}><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>;
}

export function IconSun(p: IconProps) {
  return <svg {...svg(p)}><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5" /></svg>;
}

export function IconMoon(p: IconProps) {
  return <svg {...svg(p)}><path d="M21 13.2a9 9 0 1 1-10.2-10.2 7 7 0 0 0 10.2 10.2Z" /></svg>;
}

export function IconChevronRight(p: IconProps) {
  return <svg {...svg(p)}><path d="m9 6 6 6-6 6" /></svg>;
}

export function IconDownload(p: IconProps) {
  return <svg {...svg(p)}><path d="M12 3v12m-4-4 4 4 4-4M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" /></svg>;
}

export function IconBolt(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" />
    </svg>
  );
}

export function IconChart(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <path d="M4 20V10" />
      <path d="M10 20V6" />
      <path d="M16 20v-7" />
      <path d="M22 20H2" />
    </svg>
  );
}

export function IconBuilding(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <rect x="4" y="3" width="12" height="18" rx="2" />
      <path d="M16 8h4v13" />
      <path d="M8 7h2M8 11h2M8 15h2" />
      <circle cx="18.5" cy="10" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconPlay(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <path d="M6 4.5v15l13-7.5-13-7.5Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconSquare(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconArrowRight(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

export function IconArrowLeft(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <path d="M19 12H5" />
      <path d="m11 18-6-6 6-6" />
    </svg>
  );
}

export function IconCopy(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

export function IconCheck(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <path d="m4 12.5 5 5L20 6.5" />
    </svg>
  );
}

export function IconX(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

export function IconMinus(p: IconProps) {
  return <svg {...svg(p)}><path d="M5 12h14" /></svg>;
}

export function IconChevronDown(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function IconLogout(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5" />
      <path d="M21 12H9" />
    </svg>
  );
}

export function IconRefresh(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <path d="M21 12a9 9 0 1 1-2.64-6.36L21 8" />
      <path d="M21 3v5h-5" />
    </svg>
  );
}

export function IconClock(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

export function IconCpu(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <rect x="5" y="5" width="14" height="14" rx="2" />
      <rect x="9.5" y="9.5" width="5" height="5" />
      <path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3" />
    </svg>
  );
}

export function IconCoins(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <circle cx="8" cy="8" r="5" />
      <path d="M21.5 12.5A5 5 0 0 1 12.5 21.5" />
      <path d="M5 13a5 5 0 0 0 8 8" />
    </svg>
  );
}

export function IconCheckCircle(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12 2.5 2.5 4.5-4.5" />
    </svg>
  );
}

export function IconXCircle(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <circle cx="12" cy="12" r="9" />
      <path d="m9 9 6 6M15 9l-6 6" />
    </svg>
  );
}

export function IconAlert(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9v4M12 17h.01" />
    </svg>
  );
}

export function IconPlus(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function IconKey(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <circle cx="7.5" cy="15.5" r="4.5" />
      <path d="m11 12 9-9M17 6l3 3M14.5 8.5 17 11" />
    </svg>
  );
}

export function IconShield(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <path d="M12 2 4 5.5v6c0 5 3.4 8.5 8 10.5 4.6-2 8-5.5 8-10.5v-6L12 2Z" />
      <path d="m9 11.5 2 2 4-4" />
    </svg>
  );
}

export function IconSparkles(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" />
      <path d="m12 8 1.1 2.4 2.4 1.1-2.4 1.1L12 15l-1.1-2.4-2.4-1.1 2.4-1.1L12 8Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconActivity(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <path d="M3 12h4l3-8 4 16 3-8h4" />
    </svg>
  );
}

export function IconLayers(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <path d="m12 2 9 5-9 5-9-5 9-5Z" />
      <path d="m3 12 9 5 9-5M3 17l9 5 9-5" />
    </svg>
  );
}

export function IconGitBranch(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <circle cx="6" cy="5" r="2.5" />
      <circle cx="6" cy="19" r="2.5" />
      <circle cx="18" cy="8" r="2.5" />
      <path d="M6 7.5v9M18 10.5a5.5 5.5 0 0 1-5.5 5.5H8.5" />
    </svg>
  );
}

export function IconHash(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18" />
    </svg>
  );
}

export function IconUsers(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
      <path d="M16 4.6a3.5 3.5 0 0 1 0 6.8" />
      <path d="M17.5 14.4a6.5 6.5 0 0 1 4 5.6" />
    </svg>
  );
}

export function IconMenu(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <path d="M3 6h18M3 12h18M3 18h18" />
    </svg>
  );
}

export function IconEye(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function IconEyeOff(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <path d="M3 3l18 18" />
      <path d="M10.6 5.1A9.8 9.8 0 0 1 12 5c6.5 0 10 7 10 7a17.4 17.4 0 0 1-3 3.7M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7c1.5 0 2.8-.3 4-.9" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </svg>
  );
}

export function IconSettings(p: IconProps) {
  return (
    <svg {...svg(p)}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}
