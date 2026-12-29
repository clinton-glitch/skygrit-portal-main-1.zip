import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { naira } from "../lib/format";
import { useData } from "../lib/useData";
import { useSave } from "../lib/useSave";
import type { Payment, RequestDetail } from "../types";
import { Button, Card, CardTitle, Check, Chip, FormError, Info, Modal, ModalActions } from "./ui";

const STATE: Record<Payment["attempts"][number]["status"], [string, string]> = {
  QUEUED: ["Processing", "The payment is about to be sent."],
  SENDING: ["Processing", "The payment is being sent."],
  PENDING: ["Processing", "The payment is with the bank. This page updates by itself."],
  SUCCESSFUL: ["Paid", ""],
  FAILED: ["Failed", "The passenger was not paid."],
  UNKNOWN: ["Needs checking", "The payment partner's answer was lost, so the passenger may already have been paid."],
};
const same = (a: string, b: string) => { const words = (s: string) => s.toLowerCase().split(/[^\p{L}]+/u).filter(Boolean); const bank = words(b); return words(a).every((w) => bank.includes(w)); };

function AccountCheck({ id }: { id: string }) {
  const { data, error } = useData<{ givenName: string; bankName: string | null }>(`/requests/${id}/account-check`);
  if (error) return <p role="alert" className="rounded-lg bg-[#fef3c7] px-4 py-3 text-[#8a5200]">{error}</p>;
  if (!data) return <p role="status" className="text-muted">Asking the bank who holds this account...</p>;
  const match = !!data.bankName && same(data.givenName, data.bankName);
  return (
    <div className="space-y-4">
      <dl className="grid gap-4 sm:grid-cols-2"><Info label="Name the Passenger Gave">{data.givenName}</Info><Info label="Name at the Bank">{data.bankName ?? "Not given"}</Info></dl>
      {!match && <p className="rounded-lg bg-[#fef3c7] px-4 py-3 text-[#8a5200]">The names aren't the same. Make sure this is the right account.</p>}
    </div>
  );
}

function PayModal({ request: r, again, onClose, onDone }: { request: RequestDetail; again: boolean; onClose: () => void; onDone: (r: RequestDetail, m: string) => void }) {
  const { busy, error, save } = useSave();
  const [sure, setSure] = useState(false);
  const unknown = again && r.payment?.attempts[0]?.status === "UNKNOWN";
  const pay = () => save(async () => onDone(await api.post<RequestDetail>(`/requests/${r.id}/${again ? "pay-again" : "pay"}`, again ? { confirmedNotPaid: unknown } : {}), "The payment was sent."));
  return (
    <Modal title={again ? "Pay Again" : "Pay Passenger"} sub={`${naira(r.refundValue ?? r.amount)} to ${r.customer}'s bank account`} onClose={onClose}>
      <div className="space-y-5">
        <AccountCheck id={r.id} />
        {unknown && <Check label="I checked with the payment partner and the passenger was not paid" checked={sure} onChange={setSure} />}
      </div>
      <FormError>{error}</FormError>
      <ModalActions onCancel={onClose}><Button look="primary" size="lg" busy={busy} disabled={unknown && !sure} onClick={pay}>{again ? "Pay again" : "Pay"}</Button></ModalActions>
    </Modal>
  );
}

export function PaymentCard({ request: r, onDone, reload }: { request: RequestDetail; onDone: (r: RequestDetail, m: string) => void; reload: () => void }) {
  const [open, setOpen] = useState<"pay" | "again" | "check" | null>(null);
  const p = r.payment, moving = !!p?.moving;
  useEffect(() => {
    if (!moving) return;
    const timer = setInterval(() => { if (!document.hidden) reload(); }, 15_000);
    return () => clearInterval(timer);
  }, [moving, reload]);
  if (!p) return null;
  const last = p.attempts[0], [label, text] = last ? STATE[last.status] : ["", ""];
  const waiting = ["Queue", "Review"].includes(r.status);
  const idle = p.blocked ? `This can't be paid from here. ${p.blocked}. Pay it another way${waiting ? " once it is approved" : ", then complete the request"}.`
    : waiting ? (p.automatic ? "Paid automatically once the last approval is given." : "Staff pay this once it is approved.")
    : p.canPay ? "Approved and waiting to be paid." : "No payment was made from here.";
  return (
    <Card><CardTitle action={label ? <Chip>{label}</Chip> : undefined}>Payment</CardTitle>
      <div className="space-y-5 p-6">
        <p className="text-ink-2">{last ? text : idle}{last?.reason && <> <span className="font-medium">Reason: {last.reason}</span></>}</p>
        {last && <dl className="grid grid-cols-2 gap-x-6 gap-y-5"><Info label="Amount">{naira(last.amount)}</Info><Info label="Started By">{last.by}</Info><Info label="Started On">{last.at}</Info>{last.bankName && <Info label="Name at the Bank">{last.bankName}</Info>}{last.reference && <Info label="Payment Reference">{last.reference}</Info>}</dl>}
        {(p.canPay || p.canRetry || waiting) && <div className="flex flex-wrap gap-3">
          {p.canPay && <Button look="primary" onClick={() => setOpen("pay")}>Pay</Button>}
          {p.canRetry && <Button look="primary" onClick={() => setOpen("again")}>Pay again</Button>}
          <Button onClick={() => setOpen("check")}>Check account name</Button>
        </div>}
      </div>
      {open === "check" && <Modal title="Check Account Name" onClose={() => setOpen(null)}><AccountCheck id={r.id} /></Modal>}
      {(open === "pay" || open === "again") && <PayModal request={r} again={open === "again"} onClose={() => setOpen(null)} onDone={(next, m) => { setOpen(null); onDone(next, m); }} />}
    </Card>
  );
}
