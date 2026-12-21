import { useState } from "react";
import { Phone, Mail, X } from "lucide-react";

// Edit these values to change the announcement shown at the top of every page.
// Change `id` whenever the message changes, so visitors who closed the old one see the new one.
const ANNOUNCEMENT = {
  id: "holiday-closure-2026-dec28",
  // Closure notice; it hides itself automatically from this date (the day the clinic reopens).
  closureMessage: "Our clinic is closed for in-person appointments until December 28. We reopen on December 29.",
  closureEndsOn: new Date(2026, 11, 29), // months are 0-based: 11 = December
  phoneDisplay: "+1 782-377-7813",
  phoneHref: "tel:+17823777813",
  email: "info@redsandspm.com",
};

const STORAGE_KEY = `announcement-dismissed-${ANNOUNCEMENT.id}`;

const pillClass =
  "inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs sm:text-sm font-bold text-maroon shadow-md " +
  "transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-maroon";

const AnnouncementBar = () => {
  const [isVisible, setIsVisible] = useState(() => {
    try {
      return sessionStorage.getItem(STORAGE_KEY) !== "1";
    } catch {
      return true;
    }
  });

  if (!isVisible) return null;

  const showClosure = new Date() < ANNOUNCEMENT.closureEndsOn;

  const handleClose = () => {
    setIsVisible(false);
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div
      role="region"
      aria-label="Announcement"
      className="relative overflow-hidden bg-gradient-to-r from-maroon via-[hsl(0_45%_32%)] to-maroon text-white shadow-md motion-safe:animate-banner-slide-down"
    >
      {/* Moving shine sweep */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent motion-safe:animate-banner-shine"
      />

      <div className="relative container mx-auto px-10 py-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-center">
        <span className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm sm:text-base font-semibold tracking-wide">
          <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full rounded-full bg-white opacity-75 motion-safe:animate-ping" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white" />
          </span>
          {showClosure && <strong className="font-extrabold">{ANNOUNCEMENT.closureMessage}</strong>}
          <span>{showClosure ? "Patients can still reach our staff" : "Patients can reach our staff"}</span>
        </span>
        <span className="flex flex-wrap items-center justify-center gap-2">
          <a href={ANNOUNCEMENT.phoneHref} className={pillClass}>
            <Phone className="h-3.5 w-3.5 motion-safe:animate-banner-ring" aria-hidden="true" />
            {ANNOUNCEMENT.phoneDisplay}
          </a>
          <span className="text-sm text-white/80">or</span>
          <a href={`mailto:${ANNOUNCEMENT.email}`} className={pillClass}>
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            {ANNOUNCEMENT.email}
          </a>
        </span>
      </div>

      <button
        onClick={handleClose}
        aria-label="Close announcement"
        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded hover:bg-white/15 transition-colors"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};

export default AnnouncementBar;
