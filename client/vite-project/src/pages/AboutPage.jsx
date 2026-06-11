import FeatureCard from "../components/FeatureCard";

const stack = [
    { title: "React", description: "Modern UI and routing.", icon: "UI" },
    { title: "Express", description: "API routing and middleware.", icon: "API" },
    { title: "FastAPI", description: "Python inference service.", icon: "PY" },
    { title: "PyTorch", description: "Future model integration.", icon: "ML" },
    { title: "Librosa", description: "Audio preprocessing and feature extraction.", icon: "DSP" },
    { title: "MongoDB", description: "Demo-ready storage architecture.", icon: "DB" },
];

function AboutPage() {
    return (
        <div className="mx-auto max-w-7xl space-y-12">
            <div className="rounded-[40px] border border-white/10 bg-surface/80 p-10 shadow-glow">
                <p className="text-sm uppercase tracking-[0.4em] text-primary">About Project</p>
                <h1 className="mt-4 text-4xl font-semibold text-text">Accent Shift architecture</h1>
                <p className="mt-4 max-w-3xl text-muted leading-7">
                    This product showcases a demo-ready frontend for accent conversion with a clean multi-page SaaS interface, integrated with backend inference and mock conversion services.
                </p>
            </div>

            <div className="grid gap-8 xl:grid-cols-[0.8fr_1.2fr]">
                <div className="rounded-[40px] border border-white/10 bg-surface/80 p-8 shadow-glow">
                    <p className="text-sm uppercase tracking-[0.4em] text-primary">Architecture</p>
                    <div className="mt-8 space-y-6">
                        <div className="rounded-[32px] border border-white/10 bg-[#0d1224]/90 p-6">
                            <p className="text-sm text-muted">React</p>
                            <p className="mt-3 text-xl font-semibold text-text">Frontend UI, routing, and audio workflow.</p>
                        </div>
                        <div className="relative rounded-[32px] border border-white/10 bg-[#0d1224]/90 p-6">
                            <div className="absolute inset-y-0 left-6 w-px bg-white/10" />
                            <div className="relative ml-10 space-y-5">
                                <div className="space-y-1">
                                    <p className="text-sm text-muted">Express</p>
                                    <p className="text-lg font-semibold text-text">Backend API routing and audio upload forwarding.</p>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-sm text-muted">FastAPI</p>
                                    <p className="text-lg font-semibold text-text">Audio preprocessing, feature extraction, and mock inference.</p>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-sm text-muted">ML Pipeline</p>
                                    <p className="text-lg font-semibold text-text">Accent prediction and model-ready architecture.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="rounded-[40px] border border-white/10 bg-surface/80 p-8 shadow-glow">
                    <p className="text-sm uppercase tracking-[0.4em] text-primary">Tech stack</p>
                    <div className="mt-8 grid gap-4 sm:grid-cols-2">
                        {stack.map((item) => (
                            <FeatureCard key={item.title} title={item.title} description={item.description} icon={item.icon} />
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default AboutPage;
