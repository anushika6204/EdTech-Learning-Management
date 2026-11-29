export default function DashboardPage() {
  return (
    <main className="simplePage">
      <p className="eyebrow">LEARNER DASHBOARD</p>
      <h1>Welcome back, Leo</h1>
      <section className="courseGrid" aria-label="Enrolled courses">
        <article className="courseCard">
          <p>IN PROGRESS</p>
          <h2>Modern Node.js</h2>
          <div className="progress" aria-label="68 percent complete"><span /></div>
          <p>Continue with “Modules and async work”</p>
          <button className="button" type="button">Continue learning</button>
        </article>
        <article className="courseCard">
          <p>CERTIFICATES</p>
          <h2>1 available</h2>
          <p>Complete and pass your final assessment to issue a certificate.</p>
        </article>
      </section>
    </main>
  );
}
