export default function ProgressBar({ value, color = 'blue', label }) {
  return (
    <div className="progress-track" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label || `${value}% complete`}>
      <span className={`progress-fill ${color}`} style={{ width: `${value}%` }} />
    </div>
  )
}
