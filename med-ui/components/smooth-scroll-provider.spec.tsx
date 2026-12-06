import { render, screen, waitFor } from '@testing-library/react';
import { useLenis } from 'lenis/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SmoothScrollProvider } from '@/components/smooth-scroll-provider';

let mockPathname = '/dashboard';

vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
}));

function LenisProbe({
  onInstance,
}: {
  onInstance: (lenis: ReturnType<typeof useLenis>) => void;
}) {
  const lenis = useLenis();
  onInstance(lenis);
  return <div>main content</div>;
}

describe('SmoothScrollProvider', () => {
  beforeEach(() => {
    mockPathname = '/dashboard';
  });

  it('mounts root Lenis on documentElement, resets on route change, and cleans up on unmount', async () => {
    let latestLenis: ReturnType<typeof useLenis>;

    const { rerender, unmount } = render(
      <SmoothScrollProvider>
        <LenisProbe
          onInstance={(instance) => {
            latestLenis = instance;
          }}
        />
      </SmoothScrollProvider>,
    );

    expect(screen.getByText('main content')).toBeInTheDocument();

    await waitFor(() => {
      expect(latestLenis).toBeDefined();
    });

    expect(document.documentElement).toHaveClass('lenis');
    expect(latestLenis?.options.allowNestedScroll).toBe(true);

    const resetSpy = vi.spyOn(latestLenis!, 'reset');
    mockPathname = '/main-warehouse';
    rerender(
      <SmoothScrollProvider>
        <LenisProbe
          onInstance={(instance) => {
            latestLenis = instance;
          }}
        />
      </SmoothScrollProvider>,
    );

    await waitFor(() => {
      expect(resetSpy).toHaveBeenCalledTimes(1);
    });

    unmount();
    expect(document.documentElement).not.toHaveClass('lenis');
  });
});
