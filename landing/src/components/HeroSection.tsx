import { ProductPreview } from "./ProductPreview";

export function HeroSection() {
  return (
    <section className="hero" id="top">
      <h1 className="hero-title">
        Fix your appliance <em>just by speaking</em>
      </h1>
      <p className="hero-text">
        A WhatsApp voice note in your language. Repairo finds the fault, guides the easy fixes on video, and sends a
        technician only when it's really needed.
      </p>
      <div className="hero-actions">
        <a className="button button-dark" href="#how-it-works">
          See how it works
        </a>
        <a className="button button-light" href="#video-help">
          Try video help
        </a>
      </div>
      <ProductPreview />
    </section>
  );
}
