import { MessageCircle, PhoneCall } from "lucide-react";
import { site } from "../config";
import Action from "./Action";

export default function Closing({ title, text }: { title: string; text: string }) {
  return (
    <section className="bg-violet py-20 lg:py-28">
      <div className="wrap flex flex-col justify-between gap-10 lg:flex-row lg:items-end">
        <div><h2 className="max-w-[16ch] text-display">{title}</h2><p className="mt-6 max-w-[46ch] text-lead">{text}</p></div>
        <div className="flex flex-col gap-3 sm:flex-row lg:shrink-0"><Action to={site.callUrl} look="dark"><PhoneCall aria-hidden className="size-5" />Book a free discovery call</Action><Action to={site.whatsappUrl} look="light"><MessageCircle aria-hidden className="size-5" />Message us</Action></div>
      </div>
    </section>
  );
}
