import type { ReactNode } from "react";
import plane from "../assets/login-plane.jpg";
import skygrit from "../assets/skygrit-logo.png";

/* The login layout: a form on the left, the picture on the right. Without text, the title is only read out by screen readers. */
export default function AuthShell({ title, text, children }: { title: string; text?: ReactNode; children: ReactNode }) {
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[34.6%_1fr]">
      <main className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-[416px]">
          <img src={skygrit} alt="Skygrit" className="h-[58px]" />
          <h1 className={text ? "mt-9 text-[32px] leading-10 font-semibold" : "sr-only"}>{title}</h1>
          {text && <p className="mt-1.5 text-muted">{text}</p>}
          {children}
        </div>
      </main>
      <div className="relative m-4 hidden overflow-hidden rounded-2xl bg-navy lg:block">
        <img src={plane} alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-x-0 bottom-0 h-2/5 bg-linear-to-t from-navy/90 to-transparent" />
        <p className="absolute bottom-12 left-12 max-w-lg text-[40px] leading-[46px] font-medium text-white">Revolutionizing <span className="whitespace-nowrap">Post-Booking</span> Airline Experience</p>
      </div>
    </div>
  );
}
