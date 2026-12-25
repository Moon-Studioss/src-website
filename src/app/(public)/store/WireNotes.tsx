// Only things that are true today. No order counts, free delivery or return promises until the owner confirms them.
// y / tilt: each tape sits where the wires sag at that spot, a touch off level. Printed labels in the site's own fonts: the handwriting stays on /build, for students.
const NOTES = [
  { title: "No login needed", sub: "just add and check out", href: "#order", y: 4, tilt: -1, hi: true },
  { title: "Your own order ID", sub: "for every single order", href: "#order", y: 15, tilt: .7 },
  { title: "Office in Vijayawada", sub: "come and meet us", href: "https://maps.app.goo.gl/eCW1CFXnV53qjFi26?g_st=aw", y: 3, tilt: -.6 },
  { title: "We build projects too", sub: "school and B.Tech", href: "/build", y: 13, tilt: .9 },
];

// Three jumper wires, edge to edge. They drift apart and cross, so they read as loose wires and not as a striped line.
const WIRES = [
  { color: "#1F2937", d: "M-20 34C120 14 230 24 330 40S520 62 640 40 860 16 960 34 1120 58 1220 36" },
  { color: "#F2A900", d: "M-20 24C110 30 220 36 330 48S540 46 640 32 850 30 960 44 1110 44 1220 26" },
  { color: "#D6322C", d: "M-20 42C130 26 210 16 330 32S530 56 640 48 870 22 960 26 1130 52 1220 46" },
];
function Wires({ className }: { className: string }) {
  return (
    <svg aria-hidden viewBox="0 0 1200 76" preserveAspectRatio="none" fill="none" className={`absolute left-0 h-[76px] w-full ${className}`}>
      {WIRES.map(({ color, d }) => (
        <g key={color}>
          <path d={d} vectorEffect="non-scaling-stroke" className="wire-shadow" />
          <path d={d} vectorEffect="non-scaling-stroke" stroke={color} strokeWidth="5" />
          <path d={d} vectorEffect="non-scaling-stroke" className="wire-shine" />
        </g>
      ))}
    </svg>
  );
}

/** Why buy here, written on tape and stuck to a run of jumper wires. Four on one run on desktop, two runs of two below that. */
export function WireNotes() {
  return (
    <div className="relative overflow-x-clip pt-4 pb-1 md:pt-7 md:pb-3">
      <div className="relative">
        <Wires className="top-0" />
        <Wires className="top-1/2 -scale-x-100 lg:hidden" />
        <ul className="relative max-w-7xl mx-auto px-3 md:px-6 grid grid-cols-2 lg:grid-cols-4">
          {NOTES.map(({ title, sub, href, y, tilt, hi }) => (
            <li key={title} className="h-[88px] md:h-[98px] flex justify-center items-start" style={{ paddingTop: y }}>
              {/* The link carries tilt and shadow: a shadow on the clipped tape itself would be cut off */}
              <a href={href} {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="wire-note block text-center text-[var(--ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]" style={{ "--tilt": `${tilt}deg` } as React.CSSProperties}>
                <span className={`wire-tape ${hi ? "bg-[var(--hi)]" : "bg-[#F3E6BF]"} block px-1.5 min-[360px]:px-3 md:px-6 pt-2 pb-1.5 md:pt-2.5 md:pb-2`}>
                  <span className="block whitespace-nowrap font-display font-extrabold tracking-tight text-[clamp(13px,3.9vw,17px)] md:text-xl leading-tight">{title}</span>
                  <span className="block whitespace-nowrap font-medium text-[clamp(11px,3.3vw,14px)] md:text-[15px] leading-snug text-[var(--ink)]/75">{sub}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
