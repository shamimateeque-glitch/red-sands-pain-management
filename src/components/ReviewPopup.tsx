import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Quote, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { quoteParagraphs } from "@/types/review";

interface PopupReview {
  id: string;
  name: string;
  line: string;
  serviceTitle: string | null;
  href: string | null;
}

/** When several reviews are published, how long each one shows before the next. */
const ROTATE_MS = 7000;
/** Length of the cross-fade between reviews inside the card. */
const FADE_MS = 300;
/**
 * Delay before the first review appears once reviews have loaded. Kept just
 * long enough for the slide-in animation to play rather than popping in.
 */
const FIRST_DELAY_MS = 300;
const DISMISS_KEY = "reviewPopupDismissed";

/** Pages where the popup would get in the way. */
const HIDDEN_PATHS = ["/admin", "/auth"];

/**
 * Small card in the bottom-left corner showing published patient reviews. It
 * slides in as the page loads and stays until the visitor closes it; when
 * several reviews are published, the text inside cross-fades from one to the
 * next. Closing it hides it for the rest of the visit.
 *
 * Uses the same admin-managed `service_reviews` table as the service pages, so
 * it renders nothing until at least one review is published.
 */
const ReviewPopup = () => {
  const { pathname } = useLocation();
  const [reviews, setReviews] = useState<PopupReview[]>([]);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const [contentShown, setContentShown] = useState(true);
  const [dismissed, setDismissed] = useState(
    () => typeof window !== "undefined" && sessionStorage.getItem(DISMISS_KEY) === "1"
  );

  const hiddenHere = HIDDEN_PATHS.some((p) => pathname.startsWith(p));

  useEffect(() => {
    let cancelled = false;

    const fetchReviews = async () => {
      const { data, error } = await supabase
        .from("service_reviews")
        .select("id, quote, patient_name, treatments(title, slug)")
        .eq("is_published", true)
        .order("display_order", { ascending: true });

      if (cancelled || error || !data) return;

      const items: PopupReview[] = [];
      for (const row of data as any[]) {
        const line = quoteParagraphs(row.quote ?? "")[0];
        if (!line) continue;
        items.push({
          id: row.id,
          name: row.patient_name?.trim() || "Verified Patient",
          line,
          serviceTitle: row.treatments?.title ?? null,
          href: row.treatments?.slug ? `/treatment/${row.treatments.slug}#reviews` : null,
        });
      }
      setReviews(items);
    };

    fetchReviews();
    return () => {
      cancelled = true;
    };
  }, []);

  // Slide the card in once reviews are ready; it then stays until closed.
  useEffect(() => {
    if (dismissed || hiddenHere || reviews.length === 0) {
      setVisible(false);
      return;
    }
    const timer = setTimeout(() => setVisible(true), FIRST_DELAY_MS);
    return () => clearTimeout(timer);
  }, [dismissed, hiddenHere, reviews.length]);

  // With more than one review, swap the text inside the card on a timer.
  useEffect(() => {
    if (!visible || reviews.length < 2) return;

    let fadeTimer: ReturnType<typeof setTimeout>;
    const interval = setInterval(() => {
      setContentShown(false);
      fadeTimer = setTimeout(() => {
        setIndex((i) => (i + 1) % reviews.length);
        setContentShown(true);
      }, FADE_MS);
    }, ROTATE_MS);

    return () => {
      clearInterval(interval);
      clearTimeout(fadeTimer);
    };
  }, [visible, reviews.length]);

  if (dismissed || hiddenHere || reviews.length === 0) return null;

  const review = reviews[index % reviews.length];

  const close = () => {
    sessionStorage.setItem(DISMISS_KEY, "1");
    setDismissed(true);
  };

  const content = (
    <div
      className={`flex gap-3 transition-opacity duration-300 motion-reduce:transition-none ${
        contentShown ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-semibold text-primary-foreground"
        aria-hidden="true"
      >
        {review.name.charAt(0).toUpperCase()}
      </div>
      <div className="min-w-0 pr-5">
        <p className="text-sm font-semibold text-foreground truncate">{review.name}</p>
        <p className="mt-0.5 text-sm leading-snug text-foreground/80 line-clamp-2">
          “{review.line}”
        </p>
        <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Quote className="h-3.5 w-3.5 text-primary/60 shrink-0" aria-hidden="true" />
          <span className="truncate">
            Patient review{review.serviceTitle ? ` · ${review.serviceTitle}` : ""}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-4 left-4 z-40 w-[calc(100vw-2rem)] max-w-sm transition-all duration-500 ease-out motion-reduce:transition-none ${
        visible
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-6 opacity-0"
      }`}
    >
      <div className="relative rounded-xl border border-border bg-background p-4 shadow-xl">
        <button
          type="button"
          onClick={close}
          className="absolute right-2 top-2 rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          aria-label="Hide patient reviews"
        >
          <X className="h-4 w-4" />
        </button>
        {review.href ? (
          <Link
            to={review.href}
            className="block rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            aria-label={`Read ${review.name}'s full review`}
          >
            {content}
          </Link>
        ) : (
          content
        )}
      </div>
    </div>
  );
};

export default ReviewPopup;
