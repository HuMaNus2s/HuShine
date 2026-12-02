import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";

export interface CarouselProps {
  count?: number;
  children?: ReactNode[];
  duration?: number;
  cardWidth?: string;
  cardHeight?: string;
  className?: string;
  cardClassName?: string;
}

const mod = (n: number, m: number) => ((n % m) + m) % m;

export default function Carousel({
  count,
  children,
  duration = 1600,
  cardWidth = "80vw",
  cardHeight = "20rem",
  className = "",
  cardClassName = "",
}: CarouselProps) {
  const items: ReactNode[] = children ?? Array.from({ length: count ?? 3 }, (_, i) => i);
  const total = items.length;

  const stageRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<(HTMLDivElement | null)[]>([]);

  const [active, setActive] = useState(0);
  const activeRef = useRef(0);

  const pos = useRef(0);
  const target = useRef(0);
  const elapsed = useRef(0);
  const paused = useRef(false);
  const dragging = useRef(false);
  const moved = useRef(false);
  const startX = useRef(0);
  const startPos = useRef(0);
  const metrics = useRef({ step: 1, width: 1 });
  const wheelLock = useRef(0);

  const wrapOffset = useCallback(
    (v: number) => {
      let x = mod(v, total);
      if (x > total / 2) x -= total;
      return x;
    },
    [total]
  );

  const render = useCallback(() => {
    const { step } = metrics.current;
    for (let i = 0; i < total; i++) {
      const el = cardsRef.current[i];
      if (!el) continue;
      const offset = wrapOffset(i - pos.current);
      const abs = Math.abs(offset);
      const scale = Math.max(0.78, 1 - abs * 0.14);
      const shift = offset * step * (1 - Math.min(abs, 2) * 0.08);

      el.style.transform = `translateX(${shift.toFixed(3)}rem) scale(${scale.toFixed(3)})`;
      el.style.opacity = abs < 1.35 ? String(Math.max(0, 1 - abs * 0.5)) : "0";
      el.style.zIndex = String(50 - Math.round(abs * 10));
      el.style.pointerEvents = abs < 1.35 ? "auto" : "none";
    }
    const idx = mod(Math.round(pos.current), total);
    if (idx !== activeRef.current) {
      activeRef.current = idx;
      setActive(idx);
    }
  }, [total, wrapOffset]);

  const goTo = useCallback(
    (i: number) => {
      const current = mod(Math.round(target.current), total);
      let delta = i - current;
      if (delta > total / 2) delta -= total;
      if (delta < -total / 2) delta += total;
      target.current = Math.round(target.current) + delta;
      elapsed.current = 0;
    },
    [total]
  );

  const move = useCallback((delta: number) => {
    target.current = Math.round(target.current) + delta;
    elapsed.current = 0;
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const measure = () => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const width = stage.clientWidth / rem;
      const card = cardsRef.current[0];
      const cardWidthRem = card ? card.offsetWidth / rem : width * 0.46;
      metrics.current = { width, step: cardWidthRem * 0.9 };
      render();
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [render, cardWidth, cardHeight]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) < Math.abs(e.deltaY)) return;
      e.preventDefault();
      const now = performance.now();
      if (now - wheelLock.current < 350) return;
      wheelLock.current = now;
      move(e.deltaX > 0 ? 1 : -1);
    };
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => stage.removeEventListener("wheel", onWheel);
  }, [move]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(now - last, 64);
      last = now;
      if (!dragging.current) {
        pos.current += (target.current - pos.current) * (1 - Math.pow(0.001, dt / 1000));
        if (Math.abs(target.current - pos.current) < 0.0005) pos.current = target.current;
        if (!paused.current && !document.hidden) {
          elapsed.current += dt;
          if (elapsed.current >= duration) {
            elapsed.current = 0;
            target.current = Math.round(target.current) + 1;
          }
        }
        render();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [duration, render]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    moved.current = false;
    startX.current = e.clientX;
    startPos.current = pos.current;
    e.currentTarget.setPointerCapture(e.pointerId);
    cardsRef.current.forEach((el) => el?.classList.add("duration-0"));
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const dx = (e.clientX - startX.current) / rem;
    if (Math.abs(dx) > 0.4) moved.current = true;
    pos.current = startPos.current - dx / metrics.current.step;
    target.current = pos.current;
    render();
  };

  const endDrag = () => {
    if (!dragging.current) return;
    dragging.current = false;
    cardsRef.current.forEach((el) => el?.classList.remove("duration-0"));
    target.current = Math.round(pos.current);
    elapsed.current = 0;
    window.setTimeout(() => (moved.current = false), 30);
  };

  if (total === 0) return null;

  return (
    <div
      tabIndex={0}
      aria-roledescription="carousel"
      className={`relative mx-auto w-full select-none overflow-hidden outline-none ${className}`}
      onMouseEnter={() => (paused.current = true)}
      onMouseLeave={() => (paused.current = false)}
      onFocus={() => (paused.current = true)}
      onBlur={() => (paused.current = false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          move(-1);
        }
        if (e.key === "ArrowRight") {
          e.preventDefault();
          move(1);
        }
      }}
    >
      <div
        ref={stageRef}
        className="relative flex h-80 cursor-grab touch-pan-y items-center justify-center active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {items.map((item, i) => (
          <div
            key={i}
            ref={(el) => {
              cardsRef.current[i] = el;
            }}
            onClick={() => {
              if (!moved.current) goTo(i);
            }}
            style={{ width: cardWidth, height: cardHeight }}
            className={`absolute rounded-2xl border border-b-component bg-component transition-all duration-500 ease-out will-change-transform motion-reduce:transition-none ${cardClassName}`}
          >
            {typeof item === "number" ? null : item}
          </div>
        ))}
      </div>

      <div className="flex mt-4 items-center justify-center gap-2.5">
        {items.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Слайд ${i + 1}`}
            onClick={() => goTo(i)}
            className={`h-2 rounded-full transition-all duration-500 ease-out hover:scale-125 ${
              active === i ? "w-8 bg-acsent" : "w-2 bg-component-secondary"
            }`}
          />
        ))}
      </div>
    </div>
  );
}