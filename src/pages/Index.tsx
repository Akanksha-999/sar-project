import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Satellite, Shield, Eye, ArrowRight, Scan, BarChart3 } from "lucide-react";
import { motion } from "framer-motion";
import heroImage from "@/assets/hero-satellite.jpg";

const features = [
  {
    icon: Scan,
    title: "SAR Change Detection",
    description: "Dual-sensor analysis using Sentinel-1 SAR and Sentinel-2 optical imagery with deep learning.",
  },
  {
    icon: Shield,
    title: "Protected Land Monitoring",
    description: "Cross-reference detected changes with official protected boundaries across India.",
  },
  {
    icon: Eye,
    title: "Before/After Imagery",
    description: "Visual comparison sliders for satellite imagery at different timestamps.",
  },
  {
    icon: BarChart3,
    title: "Actionable Alerts",
    description: "Auto-classified severity levels — critical, warning, or informational — with full reports.",
  },
];

export default function Index() {
  return (
    <div className="min-h-screen">
      {/* Navbar */}
      <nav className="fixed top-0 w-full z-50 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="container flex items-center justify-between h-16 px-6">
          <div className="flex items-center gap-2">
            <Satellite className="h-6 w-6 text-primary" />
            <span className="text-lg font-bold tracking-tight text-foreground">SARVIGYAN</span>
          </div>
          <Link to="/auth">
            <Button size="sm">
              Sign In
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-16 min-h-screen flex items-center">
        <div className="absolute inset-0">
          <img src={heroImage} alt="Satellite monitoring" className="w-full h-full object-cover opacity-40" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-background/30" />
        </div>
        <div className="container relative z-10 px-6 py-24">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-3xl"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
              <Satellite className="h-4 w-4" />
              AI-Powered Satellite Monitoring
            </div>
            <h1 className="text-5xl md:text-6xl font-bold tracking-tight text-foreground leading-tight mb-6">
              Detect Illegal Construction on{" "}
              <span className="text-primary">Protected Lands</span>
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mb-8 leading-relaxed">
              SARVIGYAN uses unsupervised deep learning to automatically identify man-made changes
              in SAR satellite imagery and flag illegal construction on protected zones.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/auth">
                <Button size="lg" className="text-base px-8">
                  Get Started
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Button size="lg" variant="outline" className="text-base px-8">
                Learn More
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 relative">
        <div className="container px-6">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl font-bold text-foreground mb-4">How SARVIGYAN Works</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              End-to-end pipeline from satellite data acquisition to actionable intelligence
            </p>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className="p-6 rounded-lg bg-card border border-border hover:border-primary/30 transition-colors"
              >
                <feature.icon className="h-8 w-8 text-primary mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="container px-6 text-center text-sm text-muted-foreground">
          <p>SARVIGYAN — Samrat Ashok Technological Institute, Vidisha</p>
          <p className="mt-1">Akanksha Singh & Deepak Mishra · Department of Computer Science & Engineering</p>
        </div>
      </footer>
    </div>
  );
}