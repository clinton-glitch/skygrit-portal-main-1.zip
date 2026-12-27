import type { ReactNode } from "react";

type TileProps = {
  title: string;
  text: string;
  className: string;
  textClass: string;
  children: ReactNode;
};

function Tile({ title, text, className, textClass, children }: TileProps) {
  return (
    <article
      className={`flex flex-col justify-between gap-10 rounded-[20px] p-6 sm:p-9 lg:min-h-[430px] lg:p-11 ${className}`}
    >
      <div>
        <h3 className="text-h2">{title}</h3>
        <p className={`mt-3.5 ${textClass}`}>{text}</p>
      </div>
      {children}
    </article>
  );
}

const choices = [
  ["New flight", "Recommended first"],
  ["Travel voucher", "For another trip"],
  ["Refund", "Always available"],
];

const rules: [string, boolean][] = [
  ["Approve small refunds automatically", true],
  ["Send large refunds to a manager", true],
  ["Offer a hotel after a long delay", false],
];

const systems = [
  "Passenger service system",
  "Flight information system",
  "Your own tools, by REST API",
];

const log = [
  ["Refund approved", "REQ-10001", "09:05"],
  ["Policy updated", "Economy refunds", "08:58"],
  ["Passengers alerted", "SG-402", "08:31"],
];

export default function Benefits() {
  return (
    <section id="benefits" className="section-y bg-white">
      <div className="wrap">
        <h2 className="text-h1 text-navy">What your airline gets</h2>

        <div className="mt-10 grid gap-5 lg:mt-16 lg:grid-cols-12 lg:gap-6">
          <Tile
            title="Keep more cash in the business"
            text="Rebooking offers and travel vouchers give passengers a good reason not to ask for their money back."
            className="bg-blue text-white lg:col-span-7"
            textClass="text-body text-blue-10"
          >
            <ul className="grid gap-3 sm:grid-cols-3">
              {choices.map(([name, note], i) => (
                <li key={name} className={`rounded-xl px-5 py-5 ${i === 0 ? "bg-white" : "bg-blue-60"}`}>
                  <p className={`text-h3 ${i === 0 ? "text-navy" : ""}`}>{name}</p>
                  <p className={`mt-1 text-caption ${i === 0 ? "text-muted" : "text-blue-10"}`}>{note}</p>
                </li>
              ))}
            </ul>
          </Tile>

          <Tile
            title="Your rules, not ours"
            text="Set approval limits, workflows and message templates that match how you work."
            className="bg-navy text-white lg:col-span-5"
            textClass="text-body text-blue-10"
          >
            <ul className="space-y-2.5">
              {rules.map(([rule, on]) => (
                <li key={rule} className="flex items-center justify-between gap-4 rounded-[10px] bg-blue-80 px-5 py-4 text-label">
                  {rule}
                  <span className={`flex h-6 w-11 shrink-0 rounded-full p-[3px] ${on ? "justify-end bg-teal" : "bg-muted"}`}>
                    <span className="size-4.5 rounded-full bg-white" aria-hidden />
                    <span className="sr-only">{on ? "On" : "Off"}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Tile>

          <Tile
            title="Fits what you already run"
            text="Skygrit connects to the systems your airline depends on."
            className="bg-blue-10 text-navy lg:col-span-5"
            textClass="text-body text-ink"
          >
            <ul className="space-y-2.5">
              {systems.map((s) => (
                <li key={s} className="rounded-[10px] bg-white px-5 py-4 text-label">{s}</li>
              ))}
            </ul>
          </Tile>

          <Tile
            title="Every action is on record"
            text="Encrypted data, role-based access and a full audit trail, ready for NCAA reporting."
            className="bg-teal text-white lg:col-span-7"
            textClass="text-h3 max-lg:text-[1.5rem]"
          >
            <ul className="divide-y divide-line rounded-xl bg-white px-5 py-2 text-ink sm:px-6">
              {log.map(([action, item, time]) => (
                <li key={action} className="grid grid-cols-[1fr_auto] gap-x-4 py-4 sm:grid-cols-[1fr_1fr_auto]">
                  <span className="text-label text-navy">{action}</span>
                  <span className="text-caption text-muted max-sm:row-start-2">{item}</span>
                  <span className="text-caption text-muted">{time}</span>
                </li>
              ))}
            </ul>
          </Tile>
        </div>
      </div>
    </section>
  );
}
