import { useRef, useState } from "react";
import ChatAssistant from "./components/ChatAssistant";
import Faq from "./sections/Faq";
import Hero from "./sections/Hero";
import Board from "./sections/Board";
import HowItWorks from "./sections/HowItWorks";
import Apps from "./sections/Apps";
import Benefits from "./sections/Benefits";
import Results from "./sections/Results";
import CallToAction from "./sections/CallToAction";
import Footer from "./sections/Footer";

export default function App() {
  const [chat, setChat] = useState(false);
  const launcher = useRef<HTMLButtonElement>(null);
  return (
    <>
      <a
        href="#main"
        className="absolute left-4 top-4 z-50 -translate-y-24 rounded-lg bg-white px-5 py-3 text-label text-navy focus:translate-y-0"
      >
        Skip to content
      </a>
      <Hero onAsk={() => setChat(true)} />
      <main id="main">
        <Board />
        <HowItWorks />
        <Apps />
        <Benefits />
        <Results />
        <Faq onAsk={() => setChat(true)} />
        <CallToAction />
      </main>
      <Footer />
      <ChatAssistant open={chat} setOpen={setChat} launcher={launcher} />
    </>
  );
}
