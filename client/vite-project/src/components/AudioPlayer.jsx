function AudioPlayer({ title, src }) {
    return (
        <div className="rounded-[32px] border border-white/10 bg-surface/85 p-6 shadow-glow">
            <h3 className="text-sm font-semibold text-text">{title}</h3>
            <audio controls src={src} className="mt-4 w-full rounded-3xl border border-white/10 bg-[#0b1221] p-4" />
        </div>
    );
}

export default AudioPlayer;
