"use client";

import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BsFire, BsPeopleFill, BsWechat } from "react-icons/bs";
import { CiLogout } from "react-icons/ci";
import { FaBook, FaGears, FaNewspaper } from "react-icons/fa6";
import { IoIosImages, IoIosTrophy } from "react-icons/io";
import { PiPhoneCallFill, PiSealQuestionFill, PiSquaresFour } from "react-icons/pi";
import { RiQuillPenFill } from "react-icons/ri";

const Sidebar = ({ isRoot, logout }: { isRoot: boolean; logout: () => void }) => {
  const currentPath = usePathname();
  const pathname = currentPath.split("/")[2];
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileOpener = useRef<HTMLButtonElement>(null);
  const desktopOpener = useRef<HTMLButtonElement>(null);
  const sidebar = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const backdrop = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const breakpoint = window.matchMedia("(min-width: 1024px)");
    const onFocusOut = (event: FocusEvent) => {
      if (event.target === mobileOpener.current && !event.relatedTarget &&
          breakpoint.matches && !desktopOpen) {
        requestAnimationFrame(() => {
          if (breakpoint.matches && document.activeElement === document.body) {
            desktopOpener.current?.focus();
          }
        });
      }
    };
    document.addEventListener("focusout", onFocusOut);
    const closeDrawer = (event: MediaQueryListEvent) => {
      const focused = document.activeElement;
      if (event.matches) {
        if (focused === mobileOpener.current || focused === backdrop.current ||
            (!desktopOpen && sidebar.current?.contains(focused))) {
          (desktopOpen ? closeButton.current : desktopOpener.current)?.focus();
        }
      } else if (focused === desktopOpener.current || sidebar.current?.contains(focused)) {
        mobileOpener.current?.focus();
      }
      setMobileOpen(false);
    };
    breakpoint.addEventListener("change", closeDrawer);
    return () => {
      document.removeEventListener("focusout", onFocusOut);
      breakpoint.removeEventListener("change", closeDrawer);
    };
  }, [desktopOpen]);

  useEffect(() => {
    setMobileOpen(false);
  }, [currentPath]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        mobileOpener.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const sideNavs = {
    content: [
      { title: "Banners", icon: <IoIosImages /> },
      { title: "Activities", icon: <BsFire /> },
      { title: "Courses", icon: <FaBook /> },
      { title: "News", icon: <FaNewspaper /> },
      { title: "Competitions", icon: <IoIosTrophy /> },
      { title: "Contacts", icon: <PiPhoneCallFill /> },
      { title: "Faqs", icon: <PiSealQuestionFill /> },
    ],
    customer: [
      { title: "Messages", icon: <BsWechat /> },
      { title: "Registers", icon: <RiQuillPenFill /> },
    ],
    auth: [{ title: "Account", icon: <FaGears /> }],
  };
  if (isRoot) sideNavs.auth.unshift({ title: "Users", icon: <BsPeopleFill /> });

  return (
    <div className={clsx("flex-shrink-0 text-gray-400 lg:bg-gray-800 lg:transition-[width] lg:duration-700", desktopOpen ? "lg:w-72" : "lg:w-16")}>
      <div className="px-4 pt-4 lg:hidden">
        <button
          ref={mobileOpener}
          type="button"
          aria-label="Mở thanh điều hướng"
          aria-controls="admin-sidebar"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen(true)}
          className="rounded-full p-2 hover:bg-gray-600 hover:text-gray-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <PiSquaresFour className="text-xl" />
        </button>
      </div>
      {!desktopOpen && (
        <button
          ref={desktopOpener}
          type="button"
          aria-label="Mở thanh điều hướng"
          aria-controls="admin-sidebar"
          aria-expanded={false}
          onClick={() => setDesktopOpen(true)}
          className="fixed left-8 top-8 z-10 hidden -translate-x-1/2 rounded-full p-2 hover:bg-gray-600 hover:text-gray-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:block"
        >
          <PiSquaresFour className="text-xl" />
        </button>
      )}
      {mobileOpen && (
        <button
          ref={backdrop}
          type="button"
          aria-label="Đóng thanh điều hướng"
          onClick={() => {
            setMobileOpen(false);
            mobileOpener.current?.focus();
          }}
          className="fixed inset-0 z-20 bg-black/50 lg:hidden"
        />
      )}
      <div
        ref={sidebar}
        id="admin-sidebar"
        className={clsx(
          "fixed left-0 top-0 z-30 h-screen w-72 max-w-[calc(100vw-3rem)] overflow-y-auto bg-gray-800 p-6 [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:bg-gray-600 *:mb-4",
          mobileOpen ? "block" : "hidden",
          desktopOpen ? "lg:block" : "lg:hidden"
        )}
      >
        <div className="flex p-2 justify-between gap-4">
          <Link href="/admin" className="w-4/5" onClick={() => setMobileOpen(false)}>
            <Image
              src="/logo-white.png"
              alt="Robotics and IoT HCMUS"
              width={160}
              height={100}
              className="w-auto h-auto"
            />
          </Link>
          <button
            ref={closeButton}
            type="button"
            aria-label="Đóng thanh điều hướng"
            aria-controls="admin-sidebar"
            aria-expanded="true"
            onClick={() => {
              if (window.matchMedia("(min-width: 1024px)").matches) {
                requestAnimationFrame(() => desktopOpener.current?.focus());
                setDesktopOpen(false);
              } else {
                setMobileOpen(false);
                mobileOpener.current?.focus();
              }
            }}
            className="w-1/5 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <div className="w-full aspect-square flex justify-center items-center rounded-full transition hover:bg-gray-600 hover:text-gray-200">
              <PiSquaresFour className="text-xl" />
            </div>
          </button>
        </div>
        <div>
          {Object.keys(sideNavs).map((section) => (
            <div key={section} className="mt-2">
              <p className="text-sm font-bold mb-2">{section.toUpperCase()}</p>
              <div className="*:block *:mb-2 *:px-4 *:py-3 *:rounded-xl *:cursor-pointer *:transition hover:*:bg-gray-600 hover:*:text-gray-200">
                {sideNavs[section as keyof typeof sideNavs].map((nav) => (
                  <Link
                    key={nav.title}
                    href={`/admin/${nav.title.toLowerCase()}`}
                    onClick={() => setMobileOpen(false)}
                    className={clsx(pathname === nav.title.toLowerCase() && "bg-gray-600 text-gray-200")}
                  >
                    <div className="inline-block mr-2 align-middle">{nav.icon}</div>
                    <span>{nav.title}</span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
          <div className="*:block *:mb-2 *:px-4 *:py-3 *:rounded-xl *:cursor-pointer *:transition hover:*:bg-gray-600 hover:*:text-gray-200">
            <button onClick={() => logout()} className="w-full text-left">
              <CiLogout className="inline mr-2" />
              Log out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
