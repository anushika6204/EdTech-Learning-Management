export default function CatalogPage() {
  return (
    <main className="simplePage">
      <p className="eyebrow">COURSE CATALOG</p>
      <h1>Learn with purpose</h1>
      <div className="courseGrid">
        <article className="courseCard">
          <p>INTERMEDIATE · 18 LESSONS</p>
          <h2>Modern Node.js</h2>
          <p>Build dependable APIs with Node.js and PostgreSQL.</p>
          <a className="button" href="/dashboard">Open course</a>
        </article>
        <article className="courseCard">
          <p>BEGINNER · 12 LESSONS</p>
          <h2>Accessible React</h2>
          <p>Create inclusive, responsive interfaces with proven patterns.</p>
          <a className="textButton" href="/catalog">View details →</a>
        </article>
      </div>
    </main>
  );
}
