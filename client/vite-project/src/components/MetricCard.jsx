function MetricCard({ label, value, accent }) {
    return (
        <div className="rounded-[28px] border border-white/10 bg-surface/85 p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/30">
            <p className="text-xs uppercase tracking-[0.3em] text-muted">{label}</p>
            <p className="mt-3 text-2xl font-semibold text-text">{value}</p>
            {accent && <span className="mt-2 inline-flex rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">{accent}</span>}
        </div>
    );
}

export default MetricCard;
