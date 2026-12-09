export const StatCard = ({ icon, value, label, hint, children }) => (
    <div className="card stat">
        <span className="stat-icon" aria-hidden="true">{icon}</span>
        <strong>{value}</strong>
        <span>{label}</span>
        {hint && <small className="muted">{hint}</small>}
        {children}
    </div>
);

export const Progress = ({ value = 0, max = 0, label }) => {
    const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
    return (
        <div className={`progress ${pct >= 100 ? 'full' : ''}`} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
            <span style={{ width: `${pct}%` }} />
        </div>
    );
};