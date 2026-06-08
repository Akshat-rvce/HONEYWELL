export default {
    content: ["./index.html", "./src/**/*.{js,jsx}"],
    theme: {
        extend: {
            colors: {
                background: "#0B0F19",
                surface: "#141A29",
                primary: "#5B7FFF",
                accent: "#7C4DFF",
                text: "#F5F7FA",
                muted: "#A0A7B8",
            },
            boxShadow: {
                glow: "0 20px 80px rgba(91, 127, 255, 0.14)",
            },
            backgroundImage: {
                radial: "radial-gradient(circle at top, rgba(91, 127, 255, 0.18), transparent 40%), radial-gradient(circle at bottom right, rgba(124, 77, 255, 0.12), transparent 30%)",
            },
            fontFamily: {
                sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
            },
        },
    },
    plugins: [],
}
