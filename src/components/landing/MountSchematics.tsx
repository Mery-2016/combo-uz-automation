import type { MountType } from '@/db/schema';

export function MountSchematicSvg({
  type,
  large = false,
}: {
  type: MountType;
  large?: boolean;
}) {
  const heightCls = large ? 'h-64 sm:h-72' : 'h-36';
  // Architectural engineering 1.5px technical line drawings adapting cleanly to light/dark themes
  if (type === 'wall') {
    return (
      <svg
        viewBox="0 0 240 150"
        className={`w-full ${heightCls} bg-[var(--bg-canvas)] border border-[var(--border-hairline)]`}
      >
        <rect
          x="20"
          y="18"
          width="200"
          height="114"
          fill="var(--bg-surface)"
          stroke="var(--border-hairline)"
          strokeWidth="1"
        />
        <rect
          className="mount-draw-line"
          x="64"
          y="42"
          width="112"
          height="78"
          fill="var(--bg-subtle)"
          stroke="var(--text-primary)"
          strokeWidth="1.2"
        />
        <line
          className="mount-draw-line"
          x1="120"
          y1="42"
          x2="120"
          y2="120"
          stroke="var(--text-primary)"
          strokeWidth="1"
        />
        <rect className="mount-draw-fill" x="44" y="26" width="152" height="10" fill="var(--text-primary)" />
        <rect
          className="mount-draw-line"
          x="46"
          y="36"
          width="148"
          height="58"
          fill="var(--bg-surface)"
          fillOpacity="0.82"
          stroke="var(--text-primary)"
          strokeWidth="1"
        />
        <line className="mount-draw-line" x1="46" y1="50" x2="194" y2="50" stroke="var(--border-hairline)" strokeWidth="1" />
        <line className="mount-draw-line" x1="46" y1="64" x2="194" y2="64" stroke="var(--border-hairline)" strokeWidth="1" />
        <line className="mount-draw-line" x1="46" y1="78" x2="194" y2="78" stroke="var(--border-hairline)" strokeWidth="1" />
        <line className="mount-draw-line" x1="44" y1="18" x2="64" y2="18" stroke="var(--accent-brand)" strokeWidth="1.5" />
        <line className="mount-draw-line" x1="176" y1="18" x2="196" y2="18" stroke="var(--accent-brand)" strokeWidth="1.5" />
        <text x="43" y="14" fontSize="8" fill="var(--accent-brand)" fontFamily="monospace">
          +50
        </text>
        <text x="176" y="14" fontSize="8" fill="var(--accent-brand)" fontFamily="monospace">
          +50
        </text>
      </svg>
    );
  }

  if (type === 'ceiling') {
    return (
      <svg
        viewBox="0 0 240 150"
        className={`w-full ${heightCls} bg-[var(--bg-canvas)] border border-[var(--border-hairline)]`}
      >
        <rect
          className="mount-draw-line"
          x="16"
          y="12"
          width="208"
          height="14"
          fill="var(--bg-subtle)"
          stroke="var(--text-primary)"
          strokeWidth="1.2"
        />
        <rect
          className="mount-draw-line"
          x="64"
          y="42"
          width="112"
          height="84"
          fill="var(--bg-subtle)"
          stroke="var(--text-primary)"
          strokeWidth="1.2"
        />
        <line className="mount-draw-line" x1="120" y1="42" x2="120" y2="126" stroke="var(--text-primary)" strokeWidth="1" />
        <rect className="mount-draw-fill" x="52" y="26" width="136" height="9" fill="var(--text-primary)" />
        <rect
          className="mount-draw-line"
          x="54"
          y="35"
          width="132"
          height="72"
          fill="var(--bg-surface)"
          fillOpacity="0.82"
          stroke="var(--text-primary)"
          strokeWidth="1"
        />
        <line className="mount-draw-line" x1="54" y1="53" x2="186" y2="53" stroke="var(--border-hairline)" strokeWidth="1" />
        <line className="mount-draw-line" x1="54" y1="71" x2="186" y2="71" stroke="var(--border-hairline)" strokeWidth="1" />
        <line className="mount-draw-line" x1="54" y1="89" x2="186" y2="89" stroke="var(--border-hairline)" strokeWidth="1" />
        <line className="mount-draw-line" x1="196" y1="26" x2="196" y2="42" stroke="var(--accent-brand)" strokeWidth="1.5" />
        <text x="200" y="37" fontSize="8" fill="var(--accent-brand)" fontFamily="monospace">
          ≥25
        </text>
      </svg>
    );
  }

  if (type === 'recess') {
    return (
      <svg
        viewBox="0 0 240 150"
        className={`w-full ${heightCls} bg-[var(--bg-canvas)] border border-[var(--border-hairline)]`}
      >
        <rect
          x="30"
          y="20"
          width="180"
          height="110"
          fill="var(--bg-surface)"
          stroke="var(--border-hairline)"
          strokeWidth="1"
        />
        <rect
          className="mount-draw-line"
          x="60"
          y="32"
          width="120"
          height="86"
          fill="var(--bg-subtle)"
          stroke="var(--text-primary)"
          strokeWidth="1.5"
        />
        <rect className="mount-draw-fill" x="63" y="34" width="114" height="9" fill="var(--text-primary)" />
        <rect
          className="mount-draw-line"
          x="63"
          y="43"
          width="114"
          height="52"
          fill="var(--bg-surface)"
          fillOpacity="0.88"
          stroke="var(--text-primary)"
          strokeWidth="1"
        />
        <line className="mount-draw-line" x1="63" y1="59" x2="177" y2="59" stroke="var(--border-hairline)" strokeWidth="1" />
        <line className="mount-draw-line" x1="63" y1="75" x2="177" y2="75" stroke="var(--border-hairline)" strokeWidth="1" />
        <rect
          className="mount-draw-line"
          x="50"
          y="118"
          width="140"
          height="7"
          fill="var(--border-hairline)"
          stroke="var(--text-primary)"
          strokeWidth="1"
        />
        <line className="mount-draw-line" x1="60" y1="24" x2="180" y2="24" stroke="var(--accent-brand)" strokeWidth="1.5" />
        <text x="108" y="21" fontSize="8" fill="var(--accent-brand)" fontFamily="monospace">
          W − 5mm
        </text>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 240 150"
      className={`w-full ${heightCls} bg-[var(--bg-canvas)] border border-[var(--border-hairline)]`}
    >
      <rect
        className="mount-draw-line"
        x="46"
        y="24"
        width="148"
        height="102"
        fill="var(--bg-surface)"
        stroke="var(--text-primary)"
        strokeWidth="1.5"
      />
      <rect
        className="mount-draw-line"
        x="56"
        y="34"
        width="60"
        height="82"
        fill="var(--bg-subtle)"
        stroke="var(--text-primary)"
        strokeWidth="1"
      />
      <rect
        className="mount-draw-line"
        x="124"
        y="34"
        width="60"
        height="82"
        fill="var(--bg-subtle)"
        stroke="var(--text-primary)"
        strokeWidth="1"
      />
      <rect className="mount-draw-fill" x="56" y="34" width="60" height="7" fill="var(--accent-brand)" />
      <rect
        className="mount-draw-line"
        x="58"
        y="41"
        width="56"
        height="50"
        fill="var(--bg-surface)"
        fillOpacity="0.9"
        stroke="var(--accent-brand)"
        strokeWidth="1"
      />
      <rect className="mount-draw-fill" x="124" y="34" width="60" height="7" fill="var(--accent-brand)" />
      <rect
        className="mount-draw-line"
        x="126"
        y="41"
        width="56"
        height="64"
        fill="var(--bg-surface)"
        fillOpacity="0.9"
        stroke="var(--accent-brand)"
        strokeWidth="1"
      />
      <line className="mount-draw-line" x1="120" y1="68" x2="120" y2="82" stroke="var(--text-primary)" strokeWidth="2.5" />
      <text x="64" y="138" fontSize="8" fill="var(--accent-brand)" fontFamily="monospace">
        MINIMAL GAP · 0mm
      </text>
    </svg>
  );
}
