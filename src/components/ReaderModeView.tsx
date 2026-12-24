"use client";

import type { Dictionary } from "@/dictionaries";

// A clean, text-only rendering of the entire site content.
// No animations, no canvas, no interactive forms — just readable content.

export default function ReaderModeView({ dict, onExit }: { dict: Dictionary; onExit: () => void }) {
  const { hero, about, projects, cta, contact, footer, site, readerMode } = dict;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        overflow: "auto",
        backgroundColor: "#fafaf9",
        color: "#111",
        fontFamily: "inherit",
      }}
    >
      {/* Exit button — floats top right */}
      <button
        onClick={onExit}
        style={{
          position: "sticky",
          top: "1.5rem",
          float: "right",
          marginRight: "2rem",
          marginBottom: "-3rem",
          zIndex: 10,
          padding: "0.4rem 1.1rem",
          border: "1.5px solid #111",
          borderRadius: "4px",
          background: "#fff",
          color: "#111",
          fontWeight: 700,
          fontSize: "0.85rem",
          cursor: "pointer",
          letterSpacing: "0.04em",
          textTransform: "uppercase",
        }}
        aria-label={readerMode.exitLabel}
      >
        {readerMode.exit}
      </button>

      {/* Centered content column */}
      <div style={{ maxWidth: "680px", margin: "0 auto", padding: "4rem 1.5rem 6rem" }}>

        {/* ── IDENTITY ── */}
        <header style={{ marginBottom: "3rem", borderBottom: "2px solid #111", paddingBottom: "2rem" }}>
          <p style={{ fontSize: "0.8rem", fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", color: "#666", marginBottom: "0.5rem" }}>
            {hero.availability}
          </p>
          <h1 style={{ fontSize: "3rem", fontWeight: 900, lineHeight: 1.05, letterSpacing: "-0.03em", margin: "0 0 0.5rem" }}>
            {site.name}
          </h1>
          <p style={{ fontSize: "1.1rem", color: "#444", lineHeight: 1.6, marginTop: "1rem" }}>
            {hero.description.replace(/\s*<br\s*\/?>\s*/g, " ")}
          </p>
          <p style={{ marginTop: "1rem", fontSize: "0.95rem", color: "#555" }}>
            <a href={`mailto:${contact.email}`} style={{ color: "inherit", textDecoration: "underline" }}>
              {contact.email}
            </a>
          </p>
        </header>

        {/* ── ABOUT ── */}
        <section style={{ marginBottom: "3rem" }}>
          <h2 style={headingStyle}>{about.about}</h2>
          {[about.intro, `“${cta.quote}” — ${cta.attribution}`, about.bioP1, about.bioP2].map((text, i) => (
            <p key={i} style={{ ...bodyStyle, marginTop: i ? "0.75rem" : 0 }}>{text}</p>
          ))}
        </section>

        {/* ── EDUCATION ── */}
        <section style={{ marginBottom: "3rem" }}>
          <h2 style={headingStyle}>{about.education}</h2>
          {about.educationList.map((entry, i) => (
            <div key={i} style={{ marginTop: i ? "0.75rem" : 0 }}>
              {entry.school && <p style={{ ...bodyStyle, fontWeight: 700 }}>{entry.school}</p>}
              {entry.degree && <p style={bodyStyle}>{entry.degree}</p>}
              {entry.description && <p style={bodyStyle}>{entry.description}</p>}
            </div>
          ))}
        </section>

        {/* ── EXPERIENCE ── */}
        <section style={{ marginBottom: "3rem" }}>
          <h2 style={headingStyle}>{about.clearances}</h2>
          <ul style={listStyle}>
            {about.timeline.filter((role) => role.title).map((role) => (
              <li key={role.title}>{role.title}, {role.organization} ({role.dates})</li>
            ))}
          </ul>
        </section>

        {/* ── SKILLS ── */}
        <section style={{ marginBottom: "3rem" }}>
          <h2 style={headingStyle}>{about.techArsenal}</h2>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem", marginTop: "1rem" }}>
            {about.stack.filter((group) => group.title).map((group) => (
              <div key={group.title}>
                <p style={{ fontSize: "0.75rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em", color: "#666", marginBottom: "0.35rem" }}>
                  {group.title}
                </p>
                <p style={{ fontSize: "0.9rem", color: "#333", lineHeight: 1.6 }}>
                  {group.items.map((item) => item.name).join(", ")}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* ── WORK ── */}
        <section style={{ marginBottom: "3rem" }}>
          <h2 style={headingStyle}>{projects.title}</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem", marginTop: "1rem" }}>
            {projects.list.filter((project) => project.title).map((project) => (
              <div key={project.id} style={{ borderLeft: "3px solid #111", paddingLeft: "1rem" }}>
                <p style={{ fontWeight: 800, fontSize: "1rem", marginBottom: "0.25rem" }}>
                  {project.title}
                  {[[project.github, projects.repo], [project.live, projects.live], [project.demo, projects.demo]].map(([href, label]) => href && (
                    <a key={label} href={href} target="_blank" rel="noopener noreferrer" style={{ marginLeft: "0.75rem", fontSize: "0.75rem", color: "#555", fontWeight: 600, textDecoration: "underline" }}>
                      ↗ {label}
                    </a>
                  ))}
                </p>
                <p style={{ fontSize: "0.8rem", color: "#666", fontWeight: 600, marginBottom: "0.25rem" }}>
                  {[project.role, project.subtitle, project.dates].filter(Boolean).join(" · ")}
                </p>
                <p style={{ fontSize: "0.9rem", color: "#444", lineHeight: 1.6, marginBottom: "0.35rem", whiteSpace: "pre-line" }}>
                  {project.description}
                </p>
                {project.stats && (
                  <p style={{ fontSize: "0.8rem", color: "#666", marginBottom: "0.35rem" }}>
                    {project.stats.map((stat) => `${stat.label}: ${stat.value}`).join(" · ")}
                  </p>
                )}
                <p style={{ fontSize: "0.75rem", color: "#666", letterSpacing: "0.05em" }}>
                  {project.tech.join(" · ")}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* ── CONTACT ── */}
        <section style={{ borderTop: "2px solid #111", paddingTop: "2rem" }}>
          <h2 style={headingStyle}>{cta.button}</h2>
          <p style={bodyStyle}>{contact.description}</p>
          <p style={{ marginTop: "0.75rem", fontSize: "1rem" }}>
            <strong>{contact.emailLabel}:</strong>{" "}
            <a href={`mailto:${contact.email}`} style={{ color: "#111", textDecoration: "underline" }}>
              {contact.email}
            </a>
          </p>
          {contact.social.filter((link) => link.href).map((link) => (
            <p key={link.id} style={{ marginTop: "0.35rem", fontSize: "1rem" }}>
              <strong>{link.name}:</strong>{" "}
              <a href={link.href} target="_blank" rel="noopener noreferrer" style={{ color: "#111", textDecoration: "underline" }}>
                {link.label}
              </a>
            </p>
          ))}
        </section>

        {/* Footer line */}
        <p style={{ marginTop: "3rem", fontSize: "0.75rem", color: "#aaa", textAlign: "center" }}>
          {site.name} · {footer.textOnlyMode}
        </p>
      </div>
    </div>
  );
}

const headingStyle: React.CSSProperties = {
  fontSize: "0.7rem",
  fontWeight: 900,
  letterSpacing: "0.18em",
  textTransform: "uppercase",
  color: "#111",
  borderBottom: "1px solid #ddd",
  paddingBottom: "0.4rem",
  marginBottom: "1rem",
};

const bodyStyle: React.CSSProperties = {
  fontSize: "0.975rem",
  lineHeight: 1.75,
  color: "#333",
};

const listStyle: React.CSSProperties = {
  paddingLeft: "1.25rem",
  fontSize: "0.95rem",
  lineHeight: 1.8,
  color: "#333",
};
