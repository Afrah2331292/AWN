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

// Visual progress: which stage the person is in (done / now / upcoming)
export const Steps = ({ steps, current }) => (
    <ol className="steps" aria-label="Your progress">
        {steps.map((s, i) => (
            <li key={s} className={i < current ? 'done' : i === current ? 'now' : ''} aria-current={i === current ? 'step' : undefined}>
                <span className="dot" aria-hidden="true">{i < current ? '✓' : i + 1}</span>{s}
            </li>
        ))}
    </ol>
);

// Secondary content: collapsed by default, with a count badge so nothing is lost
export const Fold = ({ title, badge, open = false, attn = false, children }) => (
    <details className={`card fold ${attn ? 'attn' : ''}`} open={open}>
        <summary><h2>{title}</h2>{badge != null && <span className="badge">{badge}</span>}</summary>
        <div className="fold-body">{children}</div>
    </details>
);