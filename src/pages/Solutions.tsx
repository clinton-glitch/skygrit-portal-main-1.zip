import Closing from "../components/Closing";
import { Mark } from "../components/Logo";
import Skygrit from "../components/Skygrit";
import Stages from "../components/Stages";
import { partIcons, solutions } from "../content";

export default function Solutions() {
  return (
    <>
      <section className="bg-plum py-16 text-white lg:py-24">
        <div className="wrap"><h1 className="max-w-[14ch] text-display">One platform, four building blocks</h1><p className="mt-7 max-w-[52ch] text-lead text-lilac">Use one or combine them all. They adapt to your business, so you can focus on growth and customers.</p></div>
      </section>
      <section className="bg-white">
        <div className="wrap">
          {solutions.map((s, i) => (
            <article key={s.id} id={s.id} className="grid scroll-mt-20 items-center gap-6 border-b-2 border-line py-12 last:border-0 md:grid-cols-[180px_1fr] lg:grid-cols-[220px_5fr_4fr] lg:gap-14 lg:py-16">
              <div className="grid h-40 w-32 place-items-center rounded-2xl bg-plum md:h-52 md:w-44"><Mark active={i} className="h-28 w-auto md:h-40" /></div>
              <div><h2 className="text-h1">{s.full}</h2><p className="mt-4 max-w-[46ch] text-lead text-soft">{s.text}</p></div>
              <ul className="flex flex-wrap gap-2 md:col-start-2 lg:col-start-3">{s.parts.map((p) => { const Icon = partIcons[p]; return <li key={p} className="flex items-center gap-2.5 rounded-lg bg-mist px-4 py-2.5 text-body font-semibold text-deep"><Icon aria-hidden className="size-5" />{p}</li>; })}</ul>
            </article>
          ))}
        </div>
      </section>
      <section className="bg-mist pt-[clamp(4.5rem,9vw,9rem)] max-lg:pb-20"><div className="wrap"><h2 className="mb-12 max-w-[16ch] text-h1 lg:mb-4">For businesses at every stage</h2><Stages /></div></section>
      <Skygrit />
      <Closing title="Find the right mix" text="Tell us about your business and we'll suggest where to start." />
    </>
  );
}
