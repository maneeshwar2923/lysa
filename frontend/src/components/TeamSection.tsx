"use client";

export default function TeamSection() {
  const team = [
    { name: "Nitin Sarvesh", role: "Model & Training Architecture" },
    { name: "Maneeshwar", role: "Data Pipeline & Backend Services" },
    { name: "Layson", role: "Frontend & User Interface" },
    { name: "Gautham", role: "Evaluation & Security Analysis" },
  ];

  return (
    <section className="py-20 md:py-24 border-b border-line bg-transparent">
      <div className="max-w-5xl mx-auto px-6">
        
        {/* Header */}
        <div className="max-w-xl mb-12">
          <p className="text-xs code-font text-fog uppercase tracking-widest font-semibold mb-2">
            06 / Project & Team
          </p>
          <h2 className="text-2xl md:text-3xl font-normal tracking-tight text-ink">
            CHRIST (Deemed to be University), Bengaluru
          </h2>
          <p className="text-xs code-font text-graphite mt-1">
            Department of Computer Science · 5BSc CS Capstone Project
          </p>
        </div>

        {/* Team Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {team.map((member, idx) => (
            <div key={idx} className="p-5 rounded bg-white/90 backdrop-blur-sm border border-line shadow-subtle">
              <div className="text-xs code-font text-fog mb-1">0{idx + 1}</div>
              <h3 className="text-base font-semibold text-ink mb-1">{member.name}</h3>
              <p className="text-xs text-graphite leading-normal">{member.role}</p>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
