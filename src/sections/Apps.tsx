import { gsap } from "gsap";
import { Check, MonitorCheck, Smartphone } from "lucide-react";
import { useMotion } from "../lib/motion";
import staff from "../assets/staff-portal.webp";
import passenger from "../assets/passenger-app.webp";

const apps = [
  {
    name: "Staff portal",
    icon: MonitorCheck,
    text: "Approve, decline or review requests, set refund and compensation rules by ticket class, and see results as they happen. It carries your airline’s own name and logo.",
  },
  {
    name: "Passenger app",
    icon: Smartphone,
    text: "Passengers sign in with a booking reference, see what happened to their flight, choose what works for them and track every request.",
  },
];

export default function Apps() {
  /* The two screens tilt up into place, then a refund request leaves the passenger app and lands in the staff queue. */
  const root = useMotion<HTMLElement>((el, wide) => {
    const $ = gsap.utils.selector(el);
    const [scene] = $("[data-scene]"), [staffPic] = $("[data-staff]"), [paxPic] = $("[data-pax]"), [chip] = $("[data-chip]");
    gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: scene, start: "top 95%", end: wide ? "top 15%" : "top 40%", scrub: 0.6 } })
      .from(staffPic, { rotateX: 32, scale: 0.88, y: 60, transformOrigin: "50% 100%", duration: 1 })
      .from(paxPic, { xPercent: 45, y: 120, rotateY: -28, duration: 0.7 }, 0.3)
      .from(paxPic, { opacity: 0, duration: 0.12 }, 0.3);
    if (!wide) return;
    gsap.set(chip, { opacity: 0 });
    gsap.timeline({ scrollTrigger: { trigger: scene, start: "center 54%", once: true, invalidateOnRefresh: true } })
      .fromTo(chip, {
        x: () => paxPic.offsetLeft + paxPic.offsetWidth * 0.3 - chip.offsetLeft,
        y: () => paxPic.offsetTop + paxPic.offsetHeight * 0.86 - chip.offsetTop,
        scale: 0.6, opacity: 0,
      }, { scale: 1.12, opacity: 1, duration: 0.45, ease: "back.out(2)", immediateRender: false })
      .to(chip, { x: 0, duration: 1.5, ease: "power2.inOut" }, "+=0.35")
      .to(chip, { y: 0, duration: 1.5, ease: "power3.inOut" }, "<")
      .to(chip, { scale: 1, duration: 0.4 }, "-=0.35")
      .from("[data-landed]", { width: 0, opacity: 0, duration: 0.4 }, "-=0.1");
  });
  return (
    <section ref={root} id="the-apps" className="section-y overflow-hidden bg-navy">
      <div className="wrap">
        <div className="text-center">
          <h2 className="text-h1 text-white">Two apps that share one record</h2>
          <p className="mx-auto mt-5 max-w-[760px] text-lead text-blue-10">
            What a passenger asks for on their digital devices appears in your
            team’s queue.
          </p>
        </div>

        <div data-scene className="relative mt-12 pb-[28%] [perspective:1600px] lg:mx-auto lg:mt-18 lg:max-w-[135svh] lg:pb-[9.5%]">
          <div
            aria-hidden
            className="absolute -inset-x-[6%] -inset-y-[8%] bg-[radial-gradient(closest-side,var(--color-blue)_30%,transparent)]"
          />
          <img
            data-staff
            src={staff}
            alt="Staff portal dashboard with refund totals, requests waiting for approval and a chart of request trends"
            width={2000}
            height={1536}
            loading="lazy"
            className="relative h-auto w-[92%] rounded-lg shadow-screen lg:w-[73%] lg:rounded-[18px]"
          />
          <img
            data-pax
            src={passenger}
            alt="Passenger app showing a cancelled New York to London flight, with options to accept a new flight, rebook, or ask for a refund, hotel or compensation"
            width={2000}
            height={1554}
            loading="lazy"
            className="absolute bottom-0 right-0 h-auto w-[62%] rounded-lg shadow-screen lg:w-[47.3%] lg:rounded-[18px]"
          />
          <p aria-hidden data-chip className="absolute left-[17%] top-[16.6%] flex h-10 items-center gap-2 rounded-full bg-navy pl-3 pr-4 text-caption font-bold whitespace-nowrap text-white shadow-card max-lg:hidden">
            <span className="size-2.5 rounded-full bg-[#ffa726]" /> New refund request
            <span data-landed className="inline-flex justify-end overflow-hidden text-[#5fdccd]"><Check className="size-4.5" /></span>
          </p>
        </div>

        <div className="mt-12 grid gap-10 md:grid-cols-2 lg:mt-18 lg:gap-20">
          {apps.map((app) => (
            <div key={app.name} className="border-t-[1.5px] border-blue-50 pt-7">
              <h3 className="flex items-center gap-3.5 text-h2 text-white"><app.icon aria-hidden className="size-8 text-blue-30" />{app.name}</h3>
              <p className="mt-3.5 text-body text-blue-10">{app.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
