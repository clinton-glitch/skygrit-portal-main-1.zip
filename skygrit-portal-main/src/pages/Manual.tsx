import { useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Info, Printer } from "lucide-react";
import Icon from "../components/Icon";
import { Button, ButtonLink, Card, PageHeader, SearchBox } from "../components/ui";
import { TOPICS } from "../data/manual";

export default function Manual() {
  const { topic } = useParams();
  const [search, setSearch] = useState("");
  const at = topic ? TOPICS.findIndex((t) => t.id === topic) : 0;
  if (at < 0) return <Navigate to="/manual" replace />;
  const t = TOPICS[at], before = TOPICS[at - 1], after = TOPICS[at + 1];
  const q = search.trim().toLowerCase();
  const found = TOPICS.filter((x) => !q || [x.name, x.about, ...x.guides.flatMap((g) => [g.title, g.note ?? "", ...g.steps])].join(" ").toLowerCase().includes(q));
  const path = (id: string) => (id === TOPICS[0].id ? "/manual" : `/manual/${id}`);

  return (
    <>
      <PageHeader title="User Manual" sub="Step-by-step guides for every part of the control panel"><Button onClick={() => window.print()}><Printer className="size-4" aria-hidden />Print This Guide</Button></PageHeader>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)] xl:grid-cols-[290px_minmax(0,1fr)]">
        <nav aria-label="Manual topics" className="no-print min-w-0 lg:sticky lg:top-22">
          <SearchBox placeholder="Search the manual" value={search} onChange={setSearch} className="sm:w-full" />
          <ul className="mt-3 max-lg:flex max-lg:gap-2 max-lg:overflow-x-auto max-lg:pb-2 lg:space-y-1">
            {found.map((x) => <li key={x.id} className="shrink-0"><Link to={path(x.id)} aria-current={x.id === t.id ? "page" : undefined} className={`flex items-center gap-3 rounded-lg px-3.5 py-2.5 font-medium whitespace-nowrap transition-colors ${x.id === t.id ? "bg-brand text-white" : "text-ink-2 hover:bg-field max-lg:bg-field"}`}><Icon name={x.icon} size={20} />{x.name}</Link></li>)}
          </ul>
          {!found.length && <p className="px-3.5 py-6 text-muted">Nothing in the manual matches "{search.trim()}".</p>}
        </nav>

        <article className="min-w-0">
          <Card className="flex flex-wrap items-center justify-between gap-5 p-6">
            <div className="flex items-start gap-4"><span className="grid size-12 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand"><Icon name={t.icon} /></span><div><h2 className="text-xl font-semibold">{t.name}</h2><p className="mt-1 max-w-[65ch] text-ink-2">{t.about}</p></div></div>
            <ButtonLink to={t.to} look="blue" className="no-print">Open {t.name}</ButtonLink>
          </Card>
          {t.guides.map((g) => (
            <Card key={g.title} className="mt-5 break-inside-avoid p-6">
              <h3 className="text-base font-semibold">{g.title}</h3>
              <ol className="mt-5">
                {g.steps.map((s, i) => (
                  <li key={s} className="relative flex gap-4 pb-5 last:pb-0">
                    {i < g.steps.length - 1 && <span aria-hidden className="absolute top-7 bottom-0 left-[13.5px] w-px bg-line" />}
                    <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-soft text-[13px] font-semibold text-brand">{i + 1}</span>
                    <p className="max-w-[70ch] pt-[3px] leading-[22px]">{s}</p>
                  </li>
                ))}
              </ol>
              {g.note && <p className="mt-5 flex max-w-[75ch] gap-3 rounded-lg bg-field px-4 py-3 leading-[22px] text-ink-2"><Info className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />{g.note}</p>}
            </Card>
          ))}
          <div className="no-print mt-6 flex flex-wrap justify-between gap-3">
            {before ? <ButtonLink to={path(before.id)}><ArrowLeft className="size-4" aria-hidden />{before.name}</ButtonLink> : <span />}
            {after && <ButtonLink to={path(after.id)}>{after.name}<ArrowRight className="size-4" aria-hidden /></ButtonLink>}
          </div>
        </article>
      </div>
    </>
  );
}
