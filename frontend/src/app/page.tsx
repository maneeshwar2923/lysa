"use client";

import Hero from "@/components/Hero";
import ProblemSection from "@/components/ProblemSection";
import PossibilitySection from "@/components/PossibilitySection";
import ArchitectureDiagram from "@/components/ArchitectureDiagram";
import ModelStatsCards from "@/components/ModelStatsCards";
import ResultsTable from "@/components/ResultsTable";
import TeamSection from "@/components/TeamSection";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <div className="min-h-screen relative text-ink selection:bg-ink selection:text-paper bg-white">
      <Hero />
      <ProblemSection />
      <PossibilitySection />
      <ArchitectureDiagram />
      <ModelStatsCards />
      <ResultsTable />
      <TeamSection />
      <Footer />
    </div>
  );
}
