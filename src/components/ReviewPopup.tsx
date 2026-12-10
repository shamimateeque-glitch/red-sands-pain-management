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

/** How long each review stays on screen, and the gap before the next one. */
const SHOW_MS = 7000;
const GAP_MS = 4000;
/** Delay before the first review appears after the page loads. */
const FIRST_DELAY_MS = 4000;
const DISMISS_KEY = "reviewPopupDismissed";

/** Pages where the popup would get in the way. */
const HIDDEN_PATHS = ["/admin", "/auth"];

/**
 * Small card in the bottom-left corner that cycles through published patient
 * reviews, one at a time: it slides in, stays for a few seconds, slides out,
 * then the next one appears. Closing it hides it for the rest of the visit.
 *
 * Uses the same admin-managed `service_reviews` table as the service pages, so
 * it renders nothing until at least one review is published.
 */
const ReviewPopup = () => {
  const { pathname } = useLocation();
  const [reviews, setReviews] = useState<PopupReview[]>([]);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(false);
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

  // Show / hide cycle.
  useEffect(() => {
    if (dismissed || hiddenHere || reviews.length === 0) {
      setVisible(false);
      return;
    }

    let timer: ReturnType<typeof setTimeout>;

    const show = () => {
      setVisible(true);
      timer = setTimeout(hide, SHOW_MS);
    };
    const hide = () => {
      setVisible(false);
      timer = setTimeout(() => {
        setIndex((i) => (i + 1) % reviews.length);
        show();
      }, GAP_MS);
    };

    timer = setTimeout(show, FIRST_DELAY_MS);
    return () => clearTimeout(timer);
  }, [dismissed, hiddenHere, reviews.length]);

  if (dismissed || hiddenHere || reviews.length === 0) return null;

  const review = reviews[index % reviews.length];

  const close = () => {
    sessionStorage.setItem(DISMISS_KEY, "1");
    setDismissed(true);
  };

  const content = (
    <div className="flex gap-3">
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
