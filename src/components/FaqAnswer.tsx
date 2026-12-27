import type { Faq } from "../data/faq";

export default function FaqAnswer({ faq }: { faq: Faq }) {
  return (
    <div className="space-y-3">
      {faq.a.map((p) => <p key={p}>{p}</p>)}
      {faq.list && <ul className="list-disc space-y-1 pl-5">{faq.list.map((i) => <li key={i}>{i}</li>)}</ul>}
      {faq.after && <p>{faq.after}</p>}
    </div>
  );
}
