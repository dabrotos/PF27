import {useEffect, useRef, useState} from 'react';

interface SwipeBackOptions {
  enabled: boolean;
  onBack: () => void;
}

interface SwipeBackState {
  swipeOffset: number;
  isSwiping: boolean;
  readyToTrigger: boolean;
}

function isInteractiveOrScrollableTarget(target: EventTarget | null, startX: number): boolean {
  if (!(target instanceof Element)) return false;

  // Never hijack Leaflet/Yandex map drags, open dialogs, or explicit opt-out zones
  if (
    target.closest(
      '.leaflet-container, [data-no-swipe], [role="dialog"], input, textarea, select, [draggable="true"]',
    )
  ) {
    return true;
  }

  // Away from the left edge bezel, avoid fighting horizontally scrollable tables/tabs
  if (startX > 40) {
    let el: Element | null = target;
    while (el && el !== document.body) {
      if (el.scrollWidth > el.clientWidth + 6) {
        const style = window.getComputedStyle(el);
        if (style.overflowX === 'auto' || style.overflowX === 'scroll') {
          return true;
        }
      }
      el = el.parentElement;
    }
  }

  return false;
}

export function useSwipeBack({enabled, onBack}: SwipeBackOptions): SwipeBackState {
  const [state, setState] = useState<SwipeBackState>({
    swipeOffset: 0,
    isSwiping: false,
    readyToTrigger: false,
  });

  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  const gestureRef = useRef<{
    active: boolean;
    mode: 'touch' | 'pointer' | null;
    pointerId: number | null;
    locked: boolean;
    startX: number;
    startY: number;
    startTime: number;
    lastDx: number;
  }>({
    active: false,
    mode: null,
    pointerId: null,
    locked: false,
    startX: 0,
    startY: 0,
    startTime: 0,
    lastDx: 0,
  });

  useEffect(() => {
    if (!enabled) {
      gestureRef.current.active = false;
      gestureRef.current.mode = null;
      gestureRef.current.pointerId = null;
      setState({swipeOffset: 0, isSwiping: false, readyToTrigger: false});
      return;
    }

    const isMobileOrTablet = () =>
      window.innerWidth <= 1180 ||
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0;

    const reset = () => {
      gestureRef.current.active = false;
      gestureRef.current.mode = null;
      gestureRef.current.pointerId = null;
      gestureRef.current.locked = false;
      gestureRef.current.lastDx = 0;
      setState({swipeOffset: 0, isSwiping: false, readyToTrigger: false});
    };

    const beginGesture = (
      mode: 'touch' | 'pointer',
      target: EventTarget | null,
      clientX: number,
      clientY: number,
      pointerId: number | null,
    ) => {
      if (!isMobileOrTablet()) {
        reset();
        return;
      }
      if (isInteractiveOrScrollableTarget(target, clientX)) {
        return;
      }
      gestureRef.current = {
        active: true,
        mode,
        pointerId,
        locked: false,
        startX: clientX,
        startY: clientY,
        startTime: performance.now(),
        lastDx: 0,
      };
    };

    const moveGesture = (clientX: number, clientY: number) => {
      const g = gestureRef.current;
      if (!g.active) return;

      const dx = clientX - g.startX;
      const dy = clientY - g.startY;
      const absDy = Math.abs(dy);

      if (!g.locked) {
        if (dx < -10 || (absDy > 24 && absDy > Math.max(0, dx))) {
          reset();
          return;
        }
        const fromBezel = g.startX <= 48;
        const thresholdDx = fromBezel ? 12 : 26;
        const ratio = fromBezel ? 1.2 : 1.7;
        if (dx >= thresholdDx && dx > absDy * ratio) {
          g.locked = true;
        } else {
          return;
        }
      }

      if (dx <= 0) {
        g.lastDx = 0;
        setState({swipeOffset: 0, isSwiping: false, readyToTrigger: false});
        return;
      }

      g.lastDx = dx;
      const damped = Math.min(120, dx * 0.65);
      const ready = dx >= 72;
      setState({
        swipeOffset: damped,
        isSwiping: true,
        readyToTrigger: ready,
      });
    };

    const endGesture = () => {
      const g = gestureRef.current;
      if (!g.active || !g.locked) {
        reset();
        return;
      }

      const elapsed = Math.max(16, performance.now() - g.startTime);
      const velocity = g.lastDx / elapsed;
      const shouldGoBack = g.lastDx >= 72 || (g.lastDx >= 40 && velocity >= 0.42);
      reset();

      if (shouldGoBack) {
        onBackRef.current();
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        reset();
        return;
      }
      const touch = e.touches[0];
      beginGesture('touch', e.target, touch.clientX, touch.clientY, null);
    };

    const handleTouchMove = (e: TouchEvent) => {
      const g = gestureRef.current;
      if (!g.active || g.mode !== 'touch' || e.touches.length !== 1) return;
      const touch = e.touches[0];
      moveGesture(touch.clientX, touch.clientY);
    };

    const handleTouchEnd = () => {
      if (gestureRef.current.mode === 'touch') {
        endGesture();
      }
    };

    // Pointer support for tablets with stylus/hybrid trackpads & browser responsive emulation
    const handlePointerDown = (e: PointerEvent) => {
      if (!e.isPrimary) return;
      // If a touch interaction already started via touchstart, don't duplicate
      if (gestureRef.current.active && gestureRef.current.mode === 'touch') return;
      const isTouchOrPen = e.pointerType === 'touch' || e.pointerType === 'pen';
      const isTabletLeftBezel = window.innerWidth <= 1180 && e.clientX <= 40;
      if (!isTouchOrPen && !isTabletLeftBezel) return;
      beginGesture('pointer', e.target, e.clientX, e.clientY, e.pointerId);
    };

    const handlePointerMove = (e: PointerEvent) => {
      const g = gestureRef.current;
      if (!g.active || g.mode !== 'pointer' || g.pointerId !== e.pointerId) return;
      moveGesture(e.clientX, e.clientY);
    };

    const handlePointerUp = (e: PointerEvent) => {
      const g = gestureRef.current;
      if (g.mode === 'pointer' && g.pointerId === e.pointerId) {
        endGesture();
      }
    };

    window.addEventListener('touchstart', handleTouchStart, {passive: true});
    window.addEventListener('touchmove', handleTouchMove, {passive: true});
    window.addEventListener('touchend', handleTouchEnd, {passive: true});
    window.addEventListener('touchcancel', reset, {passive: true});

    window.addEventListener('pointerdown', handlePointerDown, {passive: true});
    window.addEventListener('pointermove', handlePointerMove, {passive: true});
    window.addEventListener('pointerup', handlePointerUp, {passive: true});
    window.addEventListener('pointercancel', reset, {passive: true});

    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', reset);

      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', reset);
    };
  }, [enabled]);

  return state;
}
