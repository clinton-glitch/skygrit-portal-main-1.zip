import staff from "../assets/staff-portal.webp";
import passenger from "../assets/passenger-app.webp";

const apps = [
  {
    name: "Staff portal",
    text: "Approve, decline or review requests, set refund and compensation rules by ticket class, and see results as they happen. It carries your airline’s own name and logo.",
  },
  {
    name: "Passenger app",
    text: "Passengers sign in with a booking reference, see what happened to their flight, choose what works for them and track every request.",
  },
];

export default function Apps() {
  return (
    <section id="the-apps" className="section-y overflow-hidden bg-navy">
      <div className="wrap">
        <div className="text-center">
          <h2 className="text-h1 text-white">Two apps that share one record</h2>
          <p className="mx-auto mt-5 max-w-[760px] text-lead text-blue-10">
            What a passenger asks for on their phone or laptop appears in your
            team’s queue.
          </p>
        </div>

        <div className="relative mt-12 pb-[28%] lg:mt-18 lg:pb-[9.5%]">
          <div
            aria-hidden
            className="absolute -inset-x-[6%] -inset-y-[8%] bg-[radial-gradient(closest-side,var(--color-blue)_30%,transparent)]"
          />
          <img
            src={staff}
            alt="Staff portal dashboard with refund totals, requests waiting for approval and a chart of request trends"
            width={2000}
            height={1702}
            loading="lazy"
            className="relative h-auto w-[92%] rounded-lg shadow-screen lg:w-[73%] lg:rounded-[18px]"
          />
          <img
            src={passenger}
            alt="Passenger app showing a cancelled Lagos to Abuja flight, with options to accept a new flight, rebook, or ask for a refund, hotel or compensation"
            width={2000}
            height={1763}
            loading="lazy"
            className="absolute bottom-0 right-0 h-auto w-[62%] rounded-lg shadow-screen lg:w-[47.3%] lg:rounded-[18px]"
          />
        </div>

        <div className="mt-12 grid gap-10 md:grid-cols-2 lg:mt-18 lg:gap-20">
          {apps.map((app) => (
            <div key={app.name} className="border-t-[1.5px] border-blue-50 pt-7">
              <h3 className="text-h2 text-white">{app.name}</h3>
              <p className="mt-3.5 text-body text-blue-10">{app.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
