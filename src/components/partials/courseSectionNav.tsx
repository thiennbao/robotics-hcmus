"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

type Section = { id: string; title: string };

export default function CourseSectionNav({ sections, preview = false }: { sections: Section[]; preview?: boolean }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const nav = useRef<HTMLElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const [isSticky, setIsSticky] = useState(false);

  useEffect(() => {
    if (preview) {
      const element = nav.current;
      const container = element?.parentElement;
      if (!element || !container) return;
      const updateHeight = () => container.style.setProperty("--course-nav-height", `${element.offsetHeight}px`);
      const observer = new ResizeObserver(updateHeight);
      observer.observe(element);
      updateHeight();
      return () => {
        observer.disconnect();
        container.style.removeProperty("--course-nav-height");
      };
    }
    const element = nav.current;
    const container = element?.parentElement;
    const observer = new ResizeObserver(() => scheduleUpdate());
    if (element) observer.observe(element);
    if (container) observer.observe(container);

    let frame = 0;
    let sticky = false;
    const update = (synchronous = false) => {
      frame = 0;
      if (element && marker.current) {
        const markerRect = marker.current.getBoundingClientRect();
        const top = 5 * parseFloat(getComputedStyle(document.documentElement).fontSize);
        const fixed = markerRect.top < top;
        element.style.setProperty("--course-nav-left", `${markerRect.left}px`);
        element.style.setProperty("--course-nav-width", `${markerRect.width}px`);
        container?.style.setProperty("--course-nav-height", `${element.offsetHeight}px`);
        if (fixed !== sticky) {
          sticky = fixed;
          if (synchronous) flushSync(() => setIsSticky(fixed));
          else setIsSticky(fixed);
        }
      }
      const boundary = nav.current?.getBoundingClientRect().bottom ?? 160;
      const elements = sections
        .map(({ id }) => document.getElementById(id))
        .filter((element): element is HTMLElement => element !== null);
      const current = elements.reduce<HTMLElement | null>(
        (active, element) => element.getBoundingClientRect().top <= boundary + 8 ? element : active,
        null,
      );
      setActiveId(
        current
          ? (current.getBoundingClientRect().bottom > boundary || (current === elements[0] && current.getBoundingClientRect().bottom > 0 && current.getBoundingClientRect().top < (nav.current?.getBoundingClientRect().top ?? 0)) ? current.id : null)
          : (elements[0] && elements[0].getBoundingClientRect().top < window.innerHeight ? elements[0].id : null),
      );
    };
    const scheduleUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(() => update());
    };
    const onScroll = () => {
      if (frame) window.cancelAnimationFrame(frame);
      update(true);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    window.addEventListener("hashchange", scheduleUpdate);
    return () => {
      observer.disconnect();
      container?.style.removeProperty("--course-nav-height");
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", scheduleUpdate);
      window.removeEventListener("hashchange", scheduleUpdate);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [sections, preview]);

  return (
    <>
    {!preview && <span ref={marker} aria-hidden="true" className="course-nav-marker block h-0" />}
    <nav ref={nav} aria-label="Nội dung khóa học" className={`course-section-nav relative z-[9] flex flex-wrap gap-2 border-b border-slate-200 pb-5 text-sm font-bold text-primary${preview ? " course-section-nav--preview" : ""}${isSticky && !preview ? " is-sticky" : ""}`}>
      {sections.map(({ id, title }) => (
        <a
          key={id}
          href={`#${id}`}
          aria-current={activeId === id ? "location" : undefined}
          onClick={() => setActiveId(id)}
          className={`min-w-0 max-w-full rounded-md px-4 py-2.5 transition-colors hover:text-[#163675] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${activeId === id ? "bg-gray-100" : ""}`}
        >
          <span className="line-clamp-2 [overflow-wrap:anywhere]">{title}</span>
        </a>
      ))}
    </nav>
    </>
  );
}
