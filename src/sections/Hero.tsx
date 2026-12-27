import plane from "../assets/plane.webp";
import ButtonLink from "../components/ButtonLink";
import { site } from "../config";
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
        <abbr title="Lagos" className="no-underline">LOS</abbr>
        <span className="w-16 border-t-2 border-dashed border-blue-30 lg:w-21" aria-hidden />
        <span className="sr-only">to</span>
        <abbr title="Abuja" className="no-underline">ABV</abbr>
      </p>
      <p className="mt-1.5 text-caption text-muted lg:mt-3">{flight}</p>
    </div>
  );
}

export default function Hero() {
  return (
    <div id="top" className="overflow-hidden bg-navy">
      <Header />

      <div className="wrap relative z-10 flex flex-col items-center pt-12 text-center lg:pt-8">
        <h1 className="text-display text-white">
          Flight cancelled. <br className="hidden sm:block" />
          Passenger looked after.
        </h1>
        <p className="mt-6 max-w-[700px] text-lead text-blue-10 lg:mt-7">
          Skygrit gives airlines in Nigeria and across Africa one place to
          handle cancellations, rebooking, refunds and passenger alerts.
        </p>
        <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:gap-4 lg:mt-7">
          <ButtonLink href={site.demoUrl}>Request a demo</ButtonLink>
          <ButtonLink href={site.talkUrl} look="secondary">Talk to our team</ButtonLink>
        </div>
      </div>

      <div className="relative mx-auto h-[500px] w-full max-w-[1920px] sm:h-[600px] lg:aspect-[1920/660] lg:h-auto">
        <div
          aria-hidden
          className="absolute inset-x-[-40%] bottom-[-45%] top-[-14%] bg-[radial-gradient(closest-side,var(--color-blue)_45%,transparent)] lg:inset-x-[2%]"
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
        <img
          src={plane}
          alt=""
          width={2000}
          height={1124}
          fetchPriority="high"
          className="absolute left-[calc(50%+4px)] top-[4%] w-[920px] max-w-none -translate-x-1/2 sm:w-[1080px] lg:left-[48.65%] lg:w-[92.7%]"
        />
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
