'use client';

import {
  CheckCircle2Icon,
  GripVerticalIcon,
  Loader2Icon,
  MessageSquarePlusIcon,
  SendIcon,
  XIcon,
} from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuthMe } from '@/hooks/use-auth-me';
import {
  detectFeedbackRegion,
  FEEDBACK_NOTE_MAX_LENGTH,
  formatFeedbackScreen,
  formatFeedbackUser,
  submitUxFeedback,
  validateFeedbackNote,
} from '@/services/feedback.service';

const MORPH_TRANSITION = {
  type: 'spring' as const,
  stiffness: 620,
  damping: 38,
  mass: 0.15,
};

const DRAG_THRESHOLD_PX = 4;

interface DragOffset {
  x: number;
  y: number;
}

interface PopoverSize {
  width: number;
  height: number;
}

const DEFAULT_POPOVER_WIDTH = 352;
const DEFAULT_POPOVER_HEIGHT = 320;
const MIN_POPOVER_WIDTH = 300;
const MIN_POPOVER_HEIGHT = 300;

export function FeedbackPopoverMorph() {
  const pathname = usePathname();
  const { authMe } = useAuthMe();
  const uniqueId = useId();
  const containerId = `feedback-morph-${uniqueId}`;
  const titleId = `feedback-title-${uniqueId}`;
  const textareaId = `feedback-note-${uniqueId}`;

  const [isOpen, setIsOpen] = useState(false);
  const [note, setNote] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [detectedRegion, setDetectedRegion] = useState<string | null>(null);
  const [popoverSize, setPopoverSize] = useState<PopoverSize | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const didDragRef = useRef(false);
  const offsetRef = useRef<DragOffset>({ x: 0, y: 0 });

  const baseScreenLabel = formatFeedbackScreen(pathname);
  const screenPayloadLabel = formatFeedbackScreen(pathname, detectedRegion);
  const userLabel = formatFeedbackUser(authMe?.user);

  const clampOffset = useCallback((next: DragOffset): DragOffset => {
    if (typeof window === 'undefined') {
      return next;
    }
    const maxLeft = Math.max(0, window.innerWidth - 160);
    const maxUp = Math.max(0, window.innerHeight - 64);
    return {
      x: Math.min(20, Math.max(-maxLeft, next.x)),
      y: Math.min(20, Math.max(-maxUp, next.y)),
    };
  }, []);

  const startDrag = useCallback(
    (event: React.PointerEvent) => {
      if (event.button !== 0) {
        return;
      }
      const startX = event.clientX;
      const startY = event.clientY;
      const origin = offsetRef.current;
      didDragRef.current = false;

      const handlePointerMove = (moveEvent: PointerEvent) => {
        const dx = moveEvent.clientX - startX;
        const dy = moveEvent.clientY - startY;
        if (
          !didDragRef.current &&
          Math.hypot(dx, dy) > DRAG_THRESHOLD_PX
        ) {
          didDragRef.current = true;
          setIsDragging(true);
        }
        if (didDragRef.current) {
          const next = clampOffset({ x: origin.x + dx, y: origin.y + dy });
          offsetRef.current = next;
          if (containerRef.current) {
            containerRef.current.style.transform = `translate3d(${next.x}px, ${next.y}px, 0)`;
          }
        }
      };

      const handlePointerUp = () => {
        setIsDragging(false);
        setDetectedRegion(detectFeedbackRegion(containerRef.current));
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerUp);
        window.removeEventListener('pointercancel', handlePointerUp);
        if (didDragRef.current) {
          window.setTimeout(() => {
            didDragRef.current = false;
          }, 0);
        }
      };

      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
      window.addEventListener('pointercancel', handlePointerUp);
    },
    [clampOffset],
  );

  const startResize = useCallback((event: React.PointerEvent) => {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();

    const startX = event.clientX;
    const startY = event.clientY;
    const rect = popoverRef.current?.getBoundingClientRect();
    const baseWidth = rect?.width || DEFAULT_POPOVER_WIDTH;
    const baseHeight = rect?.height || DEFAULT_POPOVER_HEIGHT;

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const maxWidth =
        typeof window !== 'undefined'
          ? Math.max(MIN_POPOVER_WIDTH, Math.min(640, window.innerWidth - 32))
          : 640;
      const maxHeight =
        typeof window !== 'undefined'
          ? Math.max(MIN_POPOVER_HEIGHT, Math.min(600, window.innerHeight - 32))
          : 600;

      const nextWidth = Math.min(
        maxWidth,
        Math.max(MIN_POPOVER_WIDTH, Math.round(baseWidth + (startX - moveEvent.clientX))),
      );
      const nextHeight = Math.min(
        maxHeight,
        Math.max(MIN_POPOVER_HEIGHT, Math.round(baseHeight + (startY - moveEvent.clientY))),
      );

      setPopoverSize({ width: nextWidth, height: nextHeight });
    };

    const handlePointerUp = () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
  }, []);

  const closePopover = useCallback(() => {
    if (isSubmitting) {
      return;
    }
    setIsOpen(false);
    setErrorMessage(null);
    setIsSubmitted(false);
  }, [isSubmitting]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const timer = window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 60);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closePopover();
      }
    };
    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        closePopover();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [isOpen, closePopover]);

  const handleSubmit = async (event?: React.FormEvent) => {
    event?.preventDefault();
    const validationError = validateFeedbackNote(note);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await submitUxFeedback({
        screen: screenPayloadLabel,
        user: userLabel,
        note,
      });
      setIsSubmitted(true);
      setNote('');
      toast.success('Đã ghi nhận Feedback của bạn. Cảm ơn!');
      window.setTimeout(() => {
        setIsOpen(false);
        setIsSubmitted(false);
      }, 900);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Không thể gửi feedback lúc này.';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={containerRef}
        className={`fixed right-5 bottom-5 z-40 flex flex-col items-end select-none ${
          isDragging ? 'will-change-transform' : ''
        }`}
      >
        <AnimatePresence mode="wait" initial={false}>
          {!isOpen ? (
            <motion.button
              key="trigger"
              type="button"
              layoutId={containerId}
              transition={MORPH_TRANSITION}
              onPointerDown={startDrag}
              onClick={() => {
                if (didDragRef.current) {
                  didDragRef.current = false;
                  return;
                }
                setDetectedRegion(detectFeedbackRegion(containerRef.current));
                setIsOpen(true);
              }}
              aria-label="Mở hộp Feedback"
              className={`inline-flex h-10 touch-none items-center gap-2 rounded-full border border-border bg-card px-3.5 text-sm font-medium text-foreground shadow-md transition-colors hover:border-primary/40 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              <GripVerticalIcon className="size-3.5 text-muted-foreground" />
              <MessageSquarePlusIcon className="size-4 text-primary" />
              <motion.span layoutId={titleId}>Feedback</motion.span>
            </motion.button>
          ) : (
            <motion.div
              ref={popoverRef}
              key="popover"
              layoutId={containerId}
              transition={MORPH_TRANSITION}
              role="dialog"
              aria-modal="false"
              aria-labelledby={titleId}
              style={
                popoverSize
                  ? { width: popoverSize.width, height: popoverSize.height }
                  : undefined
              }
              className="relative w-[min(22rem,calc(100vw-2.5rem))] overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-xl select-text"
            >
              <button
                type="button"
                onPointerDown={startResize}
                aria-label="Kéo để thay đổi kích thước hộp Feedback"
                title="Kéo để phóng to / thu nhỏ"
                className="group absolute top-0 left-0 z-10 flex size-5 touch-none cursor-nwse-resize items-start justify-start p-1.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <span className="size-2 rounded-tl-[2px] border-t-2 border-l-2 border-muted-foreground/40 transition-colors group-hover:border-primary" />
              </button>

              <form
                onSubmit={(e) => void handleSubmit(e)}
                className="flex h-full flex-col gap-3 p-4"
              >
                <div
                  onPointerDown={startDrag}
                  className={`flex shrink-0 touch-none items-center justify-between gap-2 ${
                    isDragging ? 'cursor-grabbing' : 'cursor-grab'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <GripVerticalIcon className="size-3.5 text-muted-foreground" />
                    <MessageSquarePlusIcon className="size-4 text-primary" />
                    <motion.span
                      layoutId={titleId}
                      className="text-sm font-semibold"
                    >
                      Feedback
                    </motion.span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={closePopover}
                    disabled={isSubmitting}
                    aria-label="Đóng hộp Feedback"
                  >
                    <XIcon className="size-4" />
                  </Button>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                  <span>Đang ở:</span>
                  <Badge variant="secondary" className="max-w-full truncate">
                    {baseScreenLabel}
                  </Badge>
                  {detectedRegion ? (
                    <Badge variant="outline" className="max-w-full truncate">
                      Vùng: {detectedRegion}
                    </Badge>
                  ) : null}
                </div>

                {isSubmitted ? (
                  <div className="flex flex-col items-center justify-center gap-2 py-6 text-center">
                    <CheckCircle2Icon className="size-8 text-status-ok" />
                    <p className="text-sm font-medium">
                      Đã gửi Feedback thành công!
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex min-h-28 flex-1 flex-col gap-1.5">
                      <label htmlFor={textareaId} className="sr-only">
                        Nội dung Feedback
                      </label>
                      <textarea
                        id={textareaId}
                        ref={textareaRef}
                        rows={4}
                        maxLength={FEEDBACK_NOTE_MAX_LENGTH}
                        value={note}
                        onChange={(e) => {
                          setNote(e.target.value);
                          if (errorMessage) {
                            setErrorMessage(null);
                          }
                        }}
                        onKeyDown={(e) => {
                          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                            e.preventDefault();
                            void handleSubmit();
                          }
                        }}
                        placeholder="Mô tả nội dung cần cập nhật..."
                        disabled={isSubmitting}
                        aria-invalid={Boolean(errorMessage)}
                        className="min-h-20 w-full flex-1 resize-none rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none disabled:opacity-60"
                      />
                      <div className="flex shrink-0 items-center justify-between text-xs text-muted-foreground">
                        <span className="truncate">{userLabel}</span>
                        <span className="shrink-0 tabular-nums">
                          {note.trim().length}/{FEEDBACK_NOTE_MAX_LENGTH}
                        </span>
                      </div>
                    </div>

                    {errorMessage ? (
                      <p role="alert" className="shrink-0 text-xs text-destructive">
                        {errorMessage}
                      </p>
                    ) : null}

                    <div className="flex shrink-0 items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-muted-foreground">
                        Ctrl+Enter để gửi
                      </span>
                      <Button type="submit" size="sm" disabled={isSubmitting}>
                        {isSubmitting ? (
                          <>
                            <Loader2Icon className="size-3.5 animate-spin" />
                            Đang gửi...
                          </>
                        ) : (
                          <>
                            <SendIcon className="size-3.5" />
                            Gửi
                          </>
                        )}
                      </Button>
                    </div>
                  </>
                )}
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
