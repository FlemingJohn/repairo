import { RepairoLogo } from "./RepairoLogo";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <RepairoLogo />
      <a className="footer-repo" href="https://github.com/FlemingJohn/repairo" target="_blank" rel="noreferrer">
        <svg viewBox="0 0 16 16" width="18" height="18" fill="currentColor" aria-hidden="true">
          <path d="M8 0a8 8 0 0 0-2.5 15.6c.4.07.55-.17.55-.38v-1.3c-2.2.48-2.67-1.07-2.67-1.07-.36-.92-.88-1.16-.88-1.16-.72-.49.05-.48.05-.48.8.06 1.22.82 1.22.82.71 1.22 1.87.87 2.33.66.07-.51.28-.87.5-1.07-1.76-.2-3.6-.88-3.6-3.9 0-.86.3-1.57.82-2.12-.08-.2-.36-1 .08-2.1 0 0 .67-.2 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.02 2.2-.82 2.2-.82.44 1.1.16 1.9.08 2.1.5.55.82 1.26.82 2.12 0 3.03-1.85 3.7-3.61 3.9.29.24.54.72.54 1.46v2.16c0 .21.15.46.55.38A8 8 0 0 0 8 0z" />
        </svg>
        GitHub repo
      </a>
    </footer>
  );
}
