'use client';
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="simple-page container">
      <span className="eyebrow">A BRIEF PAUSE</span>
      <h1>Give this moment another try.</h1>
      <p>The store encountered a temporary problem.</p>
      <button className="button primary" style={{ marginTop: 30 }} onClick={reset}>
        Try again →
      </button>
    </main>
  );
}
