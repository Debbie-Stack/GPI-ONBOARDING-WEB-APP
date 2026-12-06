export default function LoadingState({ rows = 3 }) {
  return (
    <div className="loading-state" role="status" aria-label="Loading data">
      {Array.from({ length: rows }, (_, index) => <div className="loading-row" key={index}>
        <span className="loading-avatar" />
        <span className="loading-line" />
        <span className="loading-line short" />
      </div>)}
      <span className="sr-only">Loading data…</span>
    </div>
  )
}
