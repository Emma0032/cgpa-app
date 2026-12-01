import Link from "next/link";

const features = [
  {
    number: "01",
    title: "Calculate your CGPA",
    description:
      "Add course credits and grades to see your weighted cumulative GPA, using your institution’s grading scale.",
  },
  {
    number: "02",
    title: "See your progress",
    description:
      "Review credits earned and follow how your GPA changes from one semester to the next.",
  },
  {
    number: "03",
    title: "Keep it all together",
    description:
      "Organize course results in one place. Import them from a spreadsheet or export a copy whenever you need.",
  },
];

export default function Home() {
  return (
    <main className="landing-page">
      <header className="landing-header">
        <Link className="brand landing-brand" href="/" aria-label="Stride home">
          <span className="brand-mark"><span aria-hidden="true">✳</span></span>
          <span>stride</span>
        </Link>
        <nav className="landing-nav" aria-label="Main navigation">
          <Link className="landing-nav-link" href="#features">What you can do</Link>
          <Link className="landing-nav-link" href="/login">Sign in</Link>
          <Link className="button button-primary landing-nav-cta" href="/register">Create account</Link>
        </nav>
      </header>

      <section className="landing-hero">
        <div className="landing-copy">
          <p className="eyebrow">A CALMER WAY TO TRACK YOUR STUDIES</p>
          <h1>Your academic journey, <span>a little clearer.</span></h1>
          <p className="landing-intro">
            Stride helps you organize your courses, understand your CGPA, and
            see the progress you’re making—one semester at a time.
          </p>
          <div className="landing-actions">
            <Link className="button button-primary landing-primary-cta" href="/register">
              Get started <span aria-hidden="true">→</span>
            </Link>
            <Link className="landing-secondary-cta" href="/login">I already have an account</Link>
          </div>
          <p className="landing-note">Create an account to start building your personal study record.</p>
        </div>

        <div className="landing-visual" aria-hidden="true">
          <div className="landing-orbit landing-orbit-outer" />
          <div className="landing-orbit landing-orbit-inner" />
          <div className="landing-spark landing-spark-one">✳</div>
          <div className="landing-spark landing-spark-two">✦</div>
          <div className="landing-preview">
            <div className="landing-preview-top">
              <span className="landing-preview-mark">✳</span>
              <span>YOUR STUDY SPACE</span>
              <span className="landing-preview-status">READY WHEN YOU ARE</span>
            </div>
            <div className="landing-preview-body">
              <p className="landing-preview-label">A RECORD THAT GROWS WITH YOU</p>
              <h2>Every course.<br />Every small win.</h2>
              <p>Bring your academic progress into focus.</p>
              <div className="landing-preview-chart">
                <span />
                <span />
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>
              <div className="landing-preview-footer">
                <span>YOUR SEMESTERS</span>
                <span>ONE CLEAR VIEW <span aria-hidden="true">↗</span></span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-features" id="features">
        <div className="landing-section-heading">
          <p className="eyebrow">MADE FOR THE WHOLE JOURNEY</p>
          <h2>More clarity, less spreadsheet juggling.</h2>
          <p>Everything you need to keep track of your academic progress.</p>
        </div>
        <div className="landing-feature-grid">
          {features.map((feature) => (
            <article className="landing-feature-card" key={feature.number}>
              <span className="landing-feature-number">{feature.number}</span>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-next-step">
        <div>
          <p className="eyebrow">START WHERE YOU ARE</p>
          <h2>Your progress deserves a place of its own.</h2>
        </div>
        <Link className="button button-primary landing-primary-cta" href="/register">
          Create your account <span aria-hidden="true">→</span>
        </Link>
      </section>

      <footer className="landing-footer">
        <Link className="brand landing-brand" href="/">
          <span className="brand-mark"><span aria-hidden="true">✳</span></span>
          <span>stride</span>
        </Link>
        <span>A little more clarity for the road ahead.</span>
      </footer>
    </main>
  );
}
