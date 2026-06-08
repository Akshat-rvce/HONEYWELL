import { Link } from "react-router-dom";

function Footer() {
    return (
        <footer className="border-t border-white/10 bg-surface/95 px-4 py-10 text-sm text-muted backdrop-blur-xl md:px-8">
            <div className="mx-auto flex max-w-7xl flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div>
                    <p className="text-text font-semibold">Accent Shift</p>
                    <p className="mt-2 max-w-xl leading-6 text-muted">
                        A polished demo interface for AI-driven accent conversion with a modern SaaS look.
                    </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                    <Link to="/" className="hover:text-primary transition-colors">GitHub</Link>
                    <Link to="/about" className="hover:text-primary transition-colors">Team</Link>
                    <Link to="/about" className="hover:text-primary transition-colors">Documentation</Link>
                </div>
            </div>
        </footer>
    );
}

export default Footer;
