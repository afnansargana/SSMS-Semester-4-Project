// Ye file animated dashboard background ko handle karti hai.
import { motion } from "framer-motion";

export default function Background() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#030817]"
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_18%_16%,rgba(18,73,170,.2),transparent_38%),radial-gradient(ellipse_at_82%_20%,rgba(104,35,180,.16),transparent_34%),radial-gradient(ellipse_at_50%_100%,rgba(5,72,122,.12),transparent_44%)]" />
      <motion.div
        className="absolute -left-48 top-20 h-[30rem] w-[30rem] rounded-full bg-blue-600/10 blur-[120px]"
        animate={{
          x: [0, 55, 0],
          y: [0, 25, 0],
        }}
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />
      <motion.div
        className="absolute right-0 top-10 h-[34rem] w-[min(90vw,34rem)] rounded-full bg-violet-600/10 blur-[130px]"
        animate={{
          x: [0, -24, 0],
          y: [0, 32, 0],
        }}
        transition={{
          duration: 22,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />
      <div
        className="absolute inset-0 opacity-[.025]"
        style={{
          backgroundImage:
            "linear-gradient(#60a5fa 1px,transparent 1px),linear-gradient(90deg,#60a5fa 1px,transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />
      <svg
        className="absolute left-[18%] top-12 h-48 w-[82%] opacity-30"
        viewBox="0 0 1200 220"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient
            id="ambientWave"
            x1="0"
            x2="1"
          >
            <stop
              stopColor="#2563eb"
              stopOpacity="0"
            />
            <stop
              offset=".42"
              stopColor="#0ea5e9"
            />
            <stop
              offset=".76"
              stopColor="#7c3aed"
            />
            <stop
              offset="1"
              stopColor="#9333ea"
              stopOpacity="0"
            />
          </linearGradient>
        </defs>
        <motion.g
          animate={{ x: [-18, 18, -18] }}
          transition={{
            duration: 16,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          <path
            d="M0 125 C130 15 215 210 365 105 S570 25 715 112 930 205 1200 55"
            fill="none"
            stroke="url(#ambientWave)"
            strokeWidth="2"
          />
          <path
            d="M0 150 C135 44 235 220 380 132 S590 47 735 137 970 220 1200 82"
            fill="none"
            stroke="url(#ambientWave)"
            strokeWidth="1.2"
          />
        </motion.g>
      </svg>
    </div>
  );
}
