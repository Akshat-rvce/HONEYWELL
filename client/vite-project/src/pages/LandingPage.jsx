import { Link } from "react-router-dom";
import FeatureCard from "../components/FeatureCard";
import { motion } from "framer-motion";

const features = [
    { title: "Accent Detection", description: "Identify spoken accents with mock AI confidence.", icon: "AI" },
    { title: "Accent Conversion", description: "Toggle voice accents while preserving the natural timbre.", icon: "AC" },
    { title: "Emotion Preservation", description: "Keep expressive speech characteristics intact.", icon: "EQ" },
    { title: "Real-Time Processing", description: "Fast results for your demo workflows.", icon: "RT" },
];

const steps = [
    { title: "Upload Audio", description: "Add a WAV or MP3 file into the platform." },
    { title: "Detect Accent", description: "Review detected accent metadata instantly." },
    { title: "Choose Target Accent", description: "Select a premium accent transformation." },
    { title: "Generate Converted Audio", description: "Download a mock converted audio result." },
];

function LandingPage() {
    return (
        <div className="mx-auto max-w-7xl">
            <section className="grid gap-12 lg:grid-cols-[0.9fr_0.8fr] lg:items-center lg:gap-16">
                <div className="space-y-8">
                    <div className="inline-flex items-center rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-primary shadow-glow">
                        Start your demo with an AI-first accent pipeline.
                    </div>
                    <div className="space-y-6">
                        <h1 className="max-w-3xl text-5xl font-semibold leading-tight text-text sm:text-6xl">
                            AI Accent Conversion
                        </h1>
                        <p className="max-w-2xl text-lg leading-8 text-muted">
                            Convert speech from one accent to another while preserving natural voice characteristics.
                        </p>
                    </div>

                    <div className="flex flex-col gap-4 sm:flex-row">
                        <Link
                            to="/convert"
                            className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-primary to-accent px-8 py-4 text-sm font-semibold text-white shadow-lg shadow-primary/25 transition-transform duration-200 hover:-translate-y-1"
                        >
                            Try Demo
                        </Link>
                        <Link
                            to="/about"
                            className="inline-flex items-center justify-center rounded-full border border-white/10 bg-white/5 px-8 py-4 text-sm font-semibold text-text transition-colors duration-200 hover:border-primary/40 hover:text-primary"
                        >
                            Learn More
                        </Link>
                    </div>
                </div>

                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className="relative overflow-hidden rounded-[40px] border border-white/10 bg-surface/80 p-8 shadow-glow"
                >
                    <div className="absolute left-[-8rem] top-[-8rem] h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
                    <div className="absolute right-[-7rem] top-20 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />
                    <div className="relative z-10 grid gap-8">
                        <div className="rounded-[32px] border border-white/10 bg-[#0d1428]/90 p-6">
                            <div className="mb-4 flex items-center justify-between text-sm text-muted">
                                <span>Live Accent Transform</span>
                                <span>Demo AI</span>
                            </div>
                            <div className="grid gap-4 rounded-3xl bg-[#0b1124]/90 p-4">
                                <div className="rounded-3xl bg-[#121b34]/90 p-5">
                                    <div className="mb-4 flex items-center justify-between text-sm text-muted">
                                        <span>Original</span>
                                        <span>Hindi</span>
                                    </div>
                                    <div className="h-2 rounded-full bg-white/10">
                                        <div className="h-2 w-2/3 rounded-full bg-gradient-to-r from-primary to-accent" />
                                    </div>
                                </div>
                                <div className="rounded-3xl bg-[#121b34]/90 p-5">
                                    <div className="mb-4 flex items-center justify-between text-sm text-muted">
                                        <span>Converted</span>
                                        <span>British</span>
                                    </div>
                                    <div className="h-2 rounded-full bg-white/10">
                                        <div className="h-2 w-1/2 rounded-full bg-gradient-to-r from-accent to-primary" />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="grid gap-4 rounded-[32px] border border-white/10 bg-[#0d1224]/90 p-6">
                            <div className="flex items-center justify-between text-sm text-muted">
                                <span>Audio Waveform</span>
                                <span>Realtime</span>
                            </div>
                            <div className="h-40 rounded-[28px] border border-white/10 bg-[#090e1f] p-4">
                                <div className="grid h-full grid-cols-5 gap-3">
                                    {Array.from({ length: 20 }, (_, index) => (
                                        <span
                                            key={index}
                                            className={`block rounded-full bg-gradient-to-b from-primary to-transparent ${index % 3 ? "h-10" : "h-20"}`}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </motion.div>
            </section>

            <section className="mt-24">
                <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                    <div>
                        <p className="text-sm uppercase tracking-[0.4em] text-primary">Features</p>
                        <h2 className="mt-4 text-3xl font-semibold text-text">Built for modern demo-day workflows</h2>
                    </div>
                </div>

                <div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
                    {features.map((feature) => (
                        <FeatureCard key={feature.title} title={feature.title} description={feature.description} icon={feature.icon} />
                    ))}
                </div>
            </section>

            <section className="mt-24 rounded-[40px] border border-white/10 bg-surface/80 p-8 shadow-glow">
                <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
                    <div>
                        <p className="text-sm uppercase tracking-[0.4em] text-primary">How it works</p>
                        <h2 className="mt-4 text-3xl font-semibold text-text">Four easy steps to a polished accent demo</h2>
                        <p className="mt-4 max-w-xl text-muted leading-7">
                            Simplified workflow for exploring accent transformation from upload to converted playback.
                        </p>
                    </div>

                    <div className="grid gap-4">
                        {steps.map((step, index) => (
                            <div key={step.title} className="rounded-[28px] border border-white/10 bg-[#0b1224]/90 p-6 shadow-sm">
                                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-3xl bg-primary/10 text-lg font-semibold text-primary">
                                    {index + 1}
                                </div>
                                <h3 className="text-xl font-semibold text-text">{step.title}</h3>
                                <p className="mt-2 text-sm leading-6 text-muted">{step.description}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>
        </div>
    );
}

export default LandingPage;
