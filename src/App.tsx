import { Suspense, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { Canvas } from "@react-three/fiber";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Experience } from "./components/Experience";
import { ProductExperience } from "./components/ProductExperience";
import { SoundToggle } from "./components/SoundToggle";
import { HeroVideo } from "./components/HeroVideo";

gsap.registerPlugin(ScrollTrigger);

const chapters = [
  { id: "grove", number: "01", eyebrow: "THE ORIGIN", title: "Rooted in the\nMediterranean.", body: "A place shaped by sunlight, sea air and citrus trees. This is where the SOK story begins.", align: "left" },
  { id: "fruit", number: "02", eyebrow: "THE FRUIT", title: "Picked for\nthe moment.", body: "A closer look at the fruit behind every pour. Bright citrus, natural character and a taste of the islands.", align: "right" },
  { id: "juice", number: "03", eyebrow: "THE JUICE", title: "Sunshine,\nmade simple.", body: "A vivid expression of Mediterranean citrus. Nothing in the story should distract from the fruit itself.", align: "left" },
  { id: "product", number: "04", eyebrow: "MEET SOK", title: "A little sun.\nIn every sip.", body: "Meet the SOK carton. Rotate the product with a drag and explore the packaging in three dimensions.", align: "right" },
  { id: "closing", number: "05", eyebrow: "SOK · MEDITERRANEAN CITRUS", title: "From the grove\nto the glass.", body: "The SOK story starts with citrus and ends wherever you choose to take it.", align: "center" }
] as const;

export default function App() {
  const progress = useRef(0);
  const productProgress = useRef(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [modelError, setModelError] = useState(false);

  useEffect(() => {
    const context = gsap.context(() => {
      ScrollTrigger.create({
        trigger: "#journey",
        start: "top top",
        end: "bottom bottom",
        scrub: 0.8,
        onUpdate: (self) => { progress.current = self.progress; }
      });

      ScrollTrigger.create({
        trigger: "#product",
        start: "top bottom",
        end: "bottom top",
        scrub: 0.65,
        onUpdate: (self) => { productProgress.current = self.progress; }
      });

      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const intro = gsap.timeline({ defaults: { ease: "power2.out" } });
        intro.fromTo(".hero-content > *",
          { y: 24, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.85, stagger: 0.12, clearProps: "all" }
        );

        gsap.utils.toArray<HTMLElement>(".story-copy").forEach((element) => {
          gsap.fromTo(element,
            { y: 42, autoAlpha: 0 },
            {
              y: 0, autoAlpha: 1, duration: 0.8, ease: "power2.out",
              scrollTrigger: {
                trigger: element.closest(".story-panel") ?? element,
                start: "top 72%",
                end: "top 28%",
                toggleActions: "play reverse play reverse"
              }
            }
          );
        });

        const sceneTints = ["#e8dfcd", "#e5d7bf", "#ead8bc", "#e9dfcc", "#d9dfd0"];
        gsap.utils.toArray<HTMLElement>(".story-panel").forEach((panel, index) => {
          gsap.to(panel, {
            backgroundColor: sceneTints[index] ?? "#f5f0e6",
            ease: "power3.inOut",
            scrollTrigger: {
              trigger: panel,
              start: "top 78%",
              end: "top 22%",
              scrub: 0.7
            }
          });
        });
      }
    });

    return () => context.revert();
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const scrollTo = (id: string) => {
    setMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  };

  return (
    <main className="site-shell">
      <div className="webgl-stage" aria-hidden="true">
        <Canvas
          shadows
          dpr={[1, 1.5]}
          camera={{ position: [0, 1.1, 8], fov: 36, near: 0.1, far: 80 }}
          gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        >
          <Suspense fallback={null}>
            <Experience progress={progress} />
          </Suspense>
        </Canvas>
      </div>

      <header className="site-header">
        <button className="wordmark" onClick={() => scrollTo("top")} aria-label="SOK home">SOK<span>®</span></button>
        <nav id="primary-navigation" className={menuOpen ? "main-nav is-open" : "main-nav"} aria-label="Main navigation">
          <button onClick={() => scrollTo("journey")}>Explore</button>
          <button onClick={() => scrollTo("grove")}>Our story</button>
          <button onClick={() => scrollTo("product")}>The product</button>
        </nav>
        <div className="header-actions">
          <SoundToggle />
          <button className="menu-toggle" onClick={() => setMenuOpen((value) => !value)} aria-controls="primary-navigation" aria-expanded={menuOpen} aria-label={menuOpen ? "Close navigation" : "Open navigation"}>
            <span /><span />
          </button>
        </div>
      </header>

      <section className="hero" id="top">
        <HeroVideo />
        <div className="hero-grain" />
        <div className="hero-content">
          <p className="eyebrow"><span /> MEDITERRANEAN CITRUS · GREEK ORIGINS</p>
          <h1>A taste of<br /><em>the sun.</em></h1>
          <p className="hero-description">A journey from the grove to the glass.</p>
          <button className="text-link" onClick={() => scrollTo("journey")}>Discover SOK <ArrowDown size={16} /></button>
        </div>
        <div className="hero-index"><span>01</span><i /> THE MEDITERRANEAN</div>
        <div className="hero-note">SCROLL TO EXPLORE</div>
      </section>

      <section className="journey" id="journey" aria-label="The SOK story">
        {chapters.map((chapter) => (
          <article className={`story-panel story-${chapter.align} ${chapter.id === "product" ? "story-product" : ""}`} id={chapter.id} key={chapter.id}>
            <div className="story-copy">
              <p className="chapter-label"><span>{chapter.number}</span> / {chapter.eyebrow}</p>
              <h2>{chapter.title.split("\n").map((line, index) => <span key={line + index}>{line}{index === 0 && <br />}</span>)}</h2>
              <p className="story-body">{chapter.body}</p>
              {chapter.id === "product" && <p className="interaction-hint"><span>↔</span> DRAG TO ROTATE · SCROLL TO INSPECT</p>}
              {chapter.id === "closing" && <button className="outline-link" onClick={() => scrollTo("top")}>Back to the beginning <ArrowUpRight size={16} /></button>}
            </div>
            {chapter.id === "product" && <ProductExperience progress={productProgress} onModelError={() => setModelError(true)} />}
            <span className="panel-index">{chapter.number} — 05</span>
          </article>
        ))}
      </section>

      <footer className="site-footer">
        <div className="footer-brand">SOK<span>®</span></div>
        <div className="footer-copy"><span>MEDITERRANEAN CITRUS</span><span>GREEK ORIGINS</span></div>
        <button className="footer-contact" onClick={() => scrollTo("top")}>Explore SOK <ArrowUpRight size={15} /></button>
        <p className="footer-legal">© {new Date().getFullYear()} SOK. ALL RIGHTS RESERVED.</p>
      </footer>

      {modelError && <div className="model-notice" role="status">The SOK 3D model could not be loaded. The original carton asset could not be read.</div>}
    </main>
  );
}
