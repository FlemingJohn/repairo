import { navigationLinks } from "../content";
import { RepairoLogo } from "./RepairoLogo";

export function SiteHeader() {
  return (
    <header className="site-header">
      <RepairoLogo />
      <nav aria-label="Main" className="site-navigation">
        {navigationLinks.map((link) => (
          <a key={link.target} href={link.target}>
            {link.label}
          </a>
        ))}
      </nav>
      <a className="button button-dark button-small header-action" href="#how-it-works">
        Get started
      </a>
    </header>
  );
}
