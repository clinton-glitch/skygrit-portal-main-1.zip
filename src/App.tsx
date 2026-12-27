import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Footer from "./components/Footer";
import Header from "./components/Header";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Home from "./pages/Home";
import Solutions from "./pages/Solutions";

const TITLES: Record<string, string> = { "/about": "About June", "/solutions": "Solutions | June", "/contact": "Contact June" };

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = TITLES[pathname] ?? "June | The digital backbone for Africa's next billion-dollar companies";
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  return (
    <>
      <a href="#main" className="fixed left-4 top-4 z-50 -translate-y-24 rounded-lg bg-white px-5 py-3 font-semibold focus:translate-y-0">Skip to content</a>
      <Header key={pathname} />
      <main id="main" tabIndex={-1} className="outline-none">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/solutions" element={<Solutions />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
