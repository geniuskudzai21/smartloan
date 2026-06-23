import { useNavigate } from "react-router-dom"
import { Landmark, Sparkles, ShieldCheck, Zap } from "lucide-react"
import { Button } from "@/components/ui/button"

const features = [
  { icon: Sparkles, label: "AI Credit Scoring" },
  { icon: ShieldCheck, label: "KYC Verified" },
  { icon: Zap, label: "Instant Decisions" },
]

export default function LandingPage() {
  const navigate = useNavigate()

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#1E3A5F]">
      {/* Geometric mesh SVG overlay */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.08]">
        <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern
              id="mesh"
              width="80"
              height="80"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 80 0 L 0 0 0 80"
                fill="none"
                stroke="white"
                strokeWidth="0.5"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#mesh)">
            <animateTransform
              attributeName="transform"
              type="translate"
              values="0,0; 15,10; 0,0"
              dur="20s"
              repeatCount="indefinite"
            />
          </rect>
        </svg>
      </div>

      {/* Background accent blob */}
      <div className="pointer-events-none absolute -right-40 -top-40 h-[600px] w-[600px] animate-pulse rounded-full bg-teal-500 opacity-10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-40 h-[500px] w-[500px] animate-pulse rounded-full bg-teal-400 opacity-10 blur-3xl" />

      {/* Login pill button */}
      <div className="relative z-10 flex justify-end p-6">
        <Button
          variant="outline"
          className="rounded-full border-white/20 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20"
          onClick={() => navigate("/auth")}
        >
          Login
        </Button>
      </div>

      {/* Hero content */}
      <div className="relative z-10 mx-auto flex max-w-4xl flex-col items-center px-4 pb-24 pt-12 text-center sm:pt-20">
        {/* Logo */}
        <div className="animate-fade-in-up mb-6 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent shadow-lg">
            <Landmark className="h-6 w-6 text-white" />
          </div>
          <span className="text-2xl font-bold tracking-tight text-white">
            AI Smart Banking
          </span>
        </div>

        {/* H1 */}
        <h1 className="animate-fade-in-up text-5xl font-bold leading-tight text-white sm:text-6xl">
          AI Smart Banking
        </h1>

        {/* Paragraph */}
        <p
          className="animate-fade-in-up mt-6 max-w-xl text-lg leading-relaxed text-slate-300"
          style={{ animationDelay: "150ms" }}
        >
          Experience a modern AI-powered banking platform with intelligent loan
          assessment, seamless KYC verification, and real-time financial
          monitoring.
        </p>

        {/* CTA Button */}
        <div style={{ animationDelay: "300ms" }} className="animate-fade-in-up mt-8">
          <Button
            size="lg"
            className="rounded-full bg-accent px-8 py-4 text-base font-semibold text-white shadow-lg shadow-accent/30 transition-all duration-300 hover:scale-105 hover:shadow-xl hover:shadow-accent/40"
            onClick={() => navigate("/auth")}
          >
            Get Started
          </Button>
        </div>

        {/* Feature chips */}
        <div
          className="mt-12 flex flex-wrap justify-center gap-3"
          style={{ animationDelay: "500ms" }}
        >
          {features.map((feature, i) => {
            const Icon = feature.icon
            return (
              <div
                key={feature.label}
                className="animate-fade-in-up flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-300 backdrop-blur-sm"
                style={{ animationDelay: `${500 + i * 80}ms` }}
              >
                <Icon className="h-4 w-4 text-accent" />
                <span>{feature.label}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
