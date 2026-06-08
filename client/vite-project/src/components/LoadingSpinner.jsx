import { motion } from "framer-motion";

function LoadingSpinner() {
    return (
        <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border-4 border-white/10 border-t-primary"
        >
            <span className="sr-only">Loading</span>
        </motion.div>
    );
}

export default LoadingSpinner;
