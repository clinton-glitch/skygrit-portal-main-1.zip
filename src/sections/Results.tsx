const goals = [
  ["80%", "of cancellations resolved without help from staff"],
  ["30%", "less paid out in refunds, through smarter rebooking"],
  ["+25", "points on customer satisfaction and loyalty scores"],
];

export default function Results() {
  return (
    <section id="results" className="bg-white pb-20 lg:pb-[150px]">
      <div className="wrap">
        <h2 className="text-h1 text-navy">What we aim for in your first 90 days</h2>
        <ul className="mt-10 grid gap-10 md:grid-cols-3 lg:mt-14">
          {goals.map(([number, text]) => (
            <li key={number} className="border-t-3 border-blue pt-6">
              <p className="font-heading text-[clamp(4.5rem,5.4vw,6.5rem)] font-bold leading-[1.08] tracking-[-0.03em] text-blue">
                {number}
              </p>
              <p className="mt-2 max-w-[24ch] text-lead">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
