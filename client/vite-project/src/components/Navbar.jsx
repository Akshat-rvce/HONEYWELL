import { NavLink, Link } from "react-router-dom";

const navItems = [
    { label: "Product", to: "/" },
    { label: "Convert", to: "/convert" },
    { label: "Results", to: "/results" },
    { label: "About", to: "/about" },
];

function Navbar() {
    return (
        <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-surface/95 backdrop-blur-xl">
            <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 md:px-8">
                <Link to="/" className="flex items-center gap-3 font-semibold text-text">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent text-lg shadow-glow">
                        A
                    </span>
                    <div>
                        <p className="text-sm uppercase tracking-[0.24em] text-muted">Accent Shift</p>
                        <p className="text-lg font-semibold">AI Accent Conversion</p>
                    </div>
                </Link>

                <nav className="hidden items-center gap-6 md:flex">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            className={({ isActive }) =>
                                `transition-colors duration-200 ${isActive ? "text-primary" : "text-muted hover:text-text"
                                }`
                            }
                        >
                            {item.label}
                        </NavLink>
                    ))}
                </nav>

                <div className="hidden items-center gap-3 md:flex">
                    <Link
                        to="/convert"
                        className="rounded-full bg-gradient-to-r from-primary to-accent px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-primary/20 transition-transform duration-200 hover:-translate-y-0.5"
                    >
                        Try Demo
                    </Link>
                </div>
            </div>
        </header>
    );
}

export default Navbar;
