export default function StatusBadge({ children }) {
  const status = String(children).toLowerCase();
  const tone =
    status.includes("attention") ||
    status.includes("pending") ||
    status.includes("review") ||
    status.includes("progress")
      ? "warning"
      : status.includes("signed") ||
          status.includes("ready") ||
          status.includes("complete") ||
          status.includes("on track")
        ? "success"
        : "neutral";
  return (
    <span className={`status-badge ${tone}`}>
      <span className="status-dot" />
      {children}
    </span>
  );
}
