function ResultCard({ title, value, description }) {
    return (
        <div className="rounded-[32px] border border-white/10 bg-surface/85 p-6 shadow-glow transition-all duration-300 hover:-translate-y-1">
            <p className="text-sm uppercase tracking-[0.24em] text-muted">{title}</p>
            <p className="mt-3 text-3xl font-semibold text-text">{value}</p>
            {description && <p className="mt-3 text-sm leading-6 text-muted">{description}</p>}
        </div>
    );
}

export default ResultCard;
