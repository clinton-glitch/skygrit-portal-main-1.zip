import { CalendarDays, CircleHelp, Download, MessageCircle } from "lucide-react";
import plane from "../assets/plane.webp";
import ButtonLink from "../components/ButtonLink";
import { site } from "../config";
import { useMotion } from "../lib/motion";
import { gsap } from "gsap";
import Header from "./Header";

type FlightCardProps = {
  status: string;
  tone: string;
  flight: string;
  className?: string;
};

function FlightCard({ status, tone, flight, className = "" }: FlightCardProps) {
  return (
    <div className={`w-max rounded-2xl bg-white px-5 py-4 lg:px-6.5 lg:py-6 ${className}`}>
      <p className="flex items-center gap-2.5 text-label">
        <span className={`size-3 rounded-full ${tone}`} aria-hidden />
        {status}
      </p>
      <p className="mt-2 flex items-center gap-4 text-h2 text-navy lg:mt-3">
        <abbr title="New York" className="no-underline">JFK</abbr>
        <span className="w-16 border-t-2 border-dashed border-blue-30 lg:w-21" aria-hidden />
        <span className="sr-only">to</span>
        <abbr title="London" className="no-underline">LHR</abbr>
      </p>
      <p className="mt-1.5 text-caption text-muted lg:mt-3">{flight}</p>
    </div>
  );
}

export default function Hero({ onAsk }: { onAsk: () => void }) {
  /* The plane settles in on arrival, then climbs away as the reader scrolls. */
  const root = useMotion<HTMLDivElement>((el) => {
    gsap.from(".hero-plane-in", { yPercent: 16, scale: 0.94, duration: 1.8, ease: "expo.out" });
    const scrollTrigger = { trigger: el, start: "top top", end: "bottom top", scrub: 0.6 };
    gsap.to(".hero-plane", { yPercent: -16, scale: 1.14, ease: "none", scrollTrigger });
    gsap.to(".hero-glow", { opacity: 0.35, ease: "none", scrollTrigger });
  });
  return (
    <div ref={root} id="top" className="overflow-hidden bg-navy">
      <Header />

      <div className="wrap relative z-10 flex flex-col items-center pt-34 text-center lg:pt-[9.35rem]">
        <h1 className="text-balance font-heading text-[clamp(1.875rem,4.15vw,4.5rem)] font-bold leading-[1.1] tracking-[-0.02em] text-white">
          <span className="hero-line block">Airline infrastructure for revenue protection, </span>
          <span className="hero-line block">operational recovery and passenger continuity</span>
        </h1>
        <p className="mt-6 max-w-[760px] text-balance text-lead text-blue-10 lg:mt-7">
          Skygrit is a global infrastructure platform for airlines. It works
          across everything that happens after booking, to cut lost revenue,
          operational waste, support pressure and passenger churn when flights
          are disrupted.
        </p>
        <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:gap-4 lg:mt-7">
          <ButtonLink href={site.demoUrl}><CalendarDays aria-hidden className="size-5" />Request a demo</ButtonLink>
          <ButtonLink href={site.whatsappUrl} look="secondary" newTab><MessageCircle aria-hidden className="size-5" />Talk to our team</ButtonLink>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-8">
        <a href={site.planUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 text-label text-blue-10 underline decoration-blue-40 underline-offset-4 hover:text-white">
          <Download className="size-5" aria-hidden />
          Management plan (PDF)
        </a>
        <button type="button" onClick={onAsk} className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-label text-blue-10 underline decoration-blue-40 underline-offset-4 hover:text-white">
          <CircleHelp className="size-5" aria-hidden />
          Ask a question
        </button>
        </div>
      </div>

      <div className="relative mx-auto h-[500px] w-full max-w-[1920px] sm:h-[600px] lg:aspect-[1920/660] lg:h-auto">
        <div
          aria-hidden
          className="hero-glow absolute inset-x-[-40%] bottom-[-45%] top-[-14%] bg-[radial-gradient(closest-side,var(--color-blue)_45%,transparent)] lg:inset-x-[2%]"
        />
        <svg
          aria-hidden
          viewBox="0 0 1200 262"
          fill="none"
          className="hero-reveal absolute left-[19.3%] top-[20%] hidden w-[62.5%] lg:block"
        >
          <path
            d="M0 260C220 0 980 0 1200 260"
            stroke="var(--color-blue-30)"
            strokeWidth="2.5"
            strokeDasharray="9 9"
          />
        </svg>
        <svg aria-hidden viewBox="0 0 1200 262" className="absolute left-[19.3%] top-[20%] hidden w-[62.5%] overflow-visible lg:block">
          <path className="hero-flyer" fill="#fff" d="M22 0 6-3.5-4-17h-5l4.5 13.5L-13-3l-4-5h-3l2 8-2 8h3l4-5 8.500-.500L-9 17h5L6 3.500Z" />
        </svg>
        <div className="hero-plane absolute inset-0"><div className="hero-plane-in absolute inset-0">
        <img
          src={plane}
          alt=""
          width={2000}
          height={1124}
          fetchPriority="high"
          className="absolute left-[calc(50%+4px)] top-[4%] w-[920px] max-w-none -translate-x-1/2 sm:w-[1080px] lg:left-[48.65%] lg:w-[92.7%]"
        />
        </div></div>
        <div className="wrap absolute inset-0">
          <FlightCard
            status="Flight cancelled"
            tone="bg-error"
            flight="SG-402, today at 08:30"
            className="absolute left-5 top-[34%] sm:left-10 lg:top-[51%]"
          />
          <FlightCard
            status="New flight accepted"
            tone="bg-success"
            flight="SG-405, tomorrow at 10:00"
            className="hero-arrive absolute right-5 top-[68%] sm:right-10 lg:top-[51%]"
          />
        </div>
      </div>
    </div>
  );
}
