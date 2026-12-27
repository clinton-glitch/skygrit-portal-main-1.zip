import Hero from "./sections/Hero";
import HowItWorks from "./sections/HowItWorks";
import Apps from "./sections/Apps";
import Benefits from "./sections/Benefits";
import Results from "./sections/Results";
import CallToAction from "./sections/CallToAction";
import Footer from "./sections/Footer";

export default function App() {
  return (
    <>
      <a
        href="#main"
        className="absolute left-4 top-4 z-50 -translate-y-24 rounded-lg bg-white px-5 py-3 text-label text-navy focus:translate-y-0"
      >
        Skip to content
      </a>
      <Hero />
      <main id="main">
        <HowItWorks />
        <Apps />
        <Benefits />
        <Results />
        <CallToAction />
      </main>
      <Footer />
    </>
  );
}
