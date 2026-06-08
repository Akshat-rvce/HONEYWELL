function FeatureCard({ title, description, icon }) {
    return (
        <div className="group relative overflow-hidden rounded-[32px] border border-white/10 bg-surface/80 p-6 shadow-glow transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:bg-white/5">
            <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-3xl bg-gradient-to-br from-primary to-accent text-xl text-white shadow-lg shadow-primary/20">
                {icon}
            </div>
            <h3 className="mb-2 text-lg font-semibold text-text">{title}</h3>
            <p className="text-sm leading-6 text-muted">{description}</p>
        </div>
    );
}

export default FeatureCard;
