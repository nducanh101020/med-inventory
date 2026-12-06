'use client';

import type { LenisOptions } from 'lenis';
import { ReactLenis, useLenis } from 'lenis/react';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

const LENIS_OPTIONS: LenisOptions = {
  lerp: 0.1,
  smoothWheel: true,
  allowNestedScroll: true,
  stopInertiaOnNavigate: true,
  anchors: true,
};

function LenisRouteReset() {
  const pathname = usePathname();
  const lenis = useLenis();

  useEffect(() => {
    lenis?.reset();
  }, [lenis, pathname]);

  return null;
}

export function SmoothScrollProvider({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ReactLenis root options={LENIS_OPTIONS}>
      <LenisRouteReset />
      {children}
    </ReactLenis>
  );
}
