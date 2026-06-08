function AccentSelector({ value, onChange, accents }) {
    return (
        <div className="rounded-[28px] border border-white/10 bg-surface/85 p-5 shadow-sm">
            <label className="block text-sm font-medium text-muted">Target Accent</label>
            <select
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className="mt-3 w-full rounded-3xl border border-white/10 bg-[#0d1324] px-4 py-3 text-text outline-none ring-1 ring-transparent transition-all duration-200 hover:border-primary/40 focus:border-primary/70 focus:ring-primary/20"
            >
                {accents.map((accent) => (
                    <option key={accent} value={accent} className="bg-surface text-text">
                        {accent}
                    </option>
                ))}
            </select>
        </div>
    );
}

export default AccentSelector;
