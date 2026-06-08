import { Link } from "react-router-dom";

function NotFoundPage() {
    return (
        <div className="mx-auto max-w-3xl rounded-[40px] border border-white/10 bg-surface/80 p-12 text-center shadow-glow">
            <p className="text-sm uppercase tracking-[0.4em] text-primary">Page not found</p>
            <h1 className="mt-4 text-4xl font-semibold text-text">We couldn't find that page.</h1>
            <p className="mt-4 text-sm leading-7 text-muted">
                Return to the Accent Shift demo and continue exploring the UI.
            </p>
            <Link
                to="/"
                className="mt-8 inline-flex rounded-full bg-gradient-to-r from-primary to-accent px-8 py-4 text-sm font-semibold text-white transition hover:-translate-y-0.5"
            >
                Back to Home
            </Link>
        </div>
    );
}

export default NotFoundPage;
