import Link from "next/link";

export default function HomePage() {
  return (
    <main>
      <header className="nav">
        <Link className="brand" href="/" aria-label="EduSphere home">
          <span className="brandMark">E</span>
          <span>EduSphere</span>
        </Link>
        <nav aria-label="Primary">
          <Link href="/catalog">Catalog</Link>
          <Link href="/dashboard">Dashboard</Link>
        </nav>
        <Link className="button buttonSmall" href="/login">Sign in</Link>
      </header>

      <section className="hero">
        <div>
          <p className="eyebrow">LEARN. BUILD. GROW.</p>
          <h1>Turn curiosity into <span>real capability.</span></h1>
          <p className="heroCopy">Structured courses, practical assessments, and clear progress in one learning workspace.</p>
          <div className="actions">
            <Link className="button" href="/catalog">Explore courses</Link>
            <Link className="textButton" href="/dashboard">View my learning →</Link>
          </div>
        </div>
        <aside className="heroCard" aria-label="Course progress preview">
          <p className="cardLabel">CURRENT COURSE</p>
          <h2>Modern Node.js</h2>
          <p>Production APIs</p>
          <div className="progress" aria-label="Course progress: 68 percent"><span /></div>
          <div className="cardFooter"><strong>68%</strong><span>12 of 18 lessons</span></div>
        </aside>
      </section>

      <section className="features" aria-labelledby="feature-heading">
        <h2 id="feature-heading">Everything needed to keep learning</h2>
        <div className="featureGrid">
          <article><strong>01</strong><h3>Guided paths</h3><p>Prerequisites and lesson unlocks preserve a clear learning sequence.</p></article>
          <article><strong>02</strong><h3>Real practice</h3><p>Attempt quizzes and submit assignments with server-verified grading.</p></article>
          <article><strong>03</strong><h3>Visible growth</h3><p>Track progress, earn certificates, and identify learning risks.</p></article>
        </div>
      </section>
    </main>
  );
}
