import { ProductPreview } from "./ProductPreview";

export function HeroSection() {
  return (
    <section className="hero" id="top">
      <h1 className="hero-title">
        Fix your appliance <em>just by speaking</em>
      </h1>
      <p className="hero-text">
        Send a WhatsApp voice note and a photo, in the language you speak at home. Repairo finds the fault, fixes simple
        problems with you on a call or live video, and sends a technician with the right part only when it is really
        needed.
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
