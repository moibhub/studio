import { SiteLink } from "../components/SiteLink.tsx";
import { Slash } from "../components/Slash.tsx";

export const NotFound = () => (
  <section className="field lost" data-tone="field">
    <div className="wrap">
      <h1>This page isn’t here.</h1>
      <p className="lead">The address may have changed, or it was never one of mine. The work is a step away.</p>
      <div className="cta">
        <SiteLink className="ax-btn" to="/#work">
          <Slash />
          See the work
        </SiteLink>
      </div>
    </div>
  </section>
);
