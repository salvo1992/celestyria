/**
 * Graphic preview of the requested candle.
 * This is a stylised illustration of proportions and chosen colours — not a
 * 3D model and not a representation of the finished product.
 */

export function CandlePreview({
  shape,
  width,
  height,
  depth,
  color,
  label,
}: {
  shape: string;
  width: number;
  height: number;
  depth: number;
  color: string;
  label: string;
}) {
  const scale = Math.min(1, 18 / Math.max(height, 1));
  const h = Math.max(80, height * 12 * scale + 80);
  const w = Math.max(70, width * 12 * scale + 50);
  const d = Math.max(40, depth * 6);

  const body = () => {
    switch (shape) {
      case 'floreale':
      case 'romantica':
        return (
          <g>
            {[0, 1, 2, 3, 4, 5].map((index) => {
              const angle = (index / 6) * Math.PI * 2;
              return (
                <ellipse
                  key={index}
                  cx={w / 2 + Math.cos(angle) * w * 0.18}
                  cy={h * 0.52 + Math.sin(angle) * h * 0.12}
                  rx={w * 0.22}
                  ry={h * 0.16}
                  fill={color}
                  opacity={0.92}
                  stroke="#C7A66B"
                  strokeWidth="0.6"
                />
              );
            })}
            <ellipse cx={w / 2} cy={h * 0.52} rx={w * 0.16} ry={h * 0.11} fill={color} stroke="#C7A66B" strokeWidth="0.8" />
          </g>
        );
      case 'geometrica':
      case 'minimalista':
        return (
          <g>
            <rect x={w * 0.2} y={h * 0.4} width={w * 0.6} height={h * 0.5} fill={color} rx="2" stroke="#C7A66B" strokeWidth="0.7" />
            <path d={`M${w * 0.2} ${h * 0.4} Q${w / 2} ${h * 0.22} ${w * 0.8} ${h * 0.4}`} fill="none" stroke="#C7A66B" strokeWidth="1" />
          </g>
        );
      case 'fantasy':
      case 'scultorea':
        return (
          <g>
            <path
              d={`M${w * 0.28} ${h * 0.9} L${w * 0.32} ${h * 0.42} L${w / 2} ${h * 0.26} L${w * 0.68} ${h * 0.42} L${w * 0.72} ${h * 0.9} Z`}
              fill={color}
              stroke="#C7A66B"
              strokeWidth="0.8"
            />
            <rect x={w * 0.45} y={h * 0.5} width={w * 0.1} height={h * 0.14} fill="#203D32" opacity="0.35" rx="1" />
          </g>
        );
      case 'natalizia':
        return (
          <g>
            <path d={`M${w / 2} ${h * 0.28} L${w * 0.24} ${h * 0.9} H${w * 0.76} Z`} fill={color} stroke="#C7A66B" strokeWidth="0.8" />
            <circle cx={w / 2} cy={h * 0.24} r={w * 0.05} fill="#C7A66B" />
          </g>
        );
      default:
        return (
          <g>
            <rect x={w * 0.26} y={h * 0.34} width={w * 0.48} height={h * 0.56} rx={w * 0.08} fill={color} stroke="#C7A66B" strokeWidth="0.7" />
          </g>
        );
    }
  };

  return (
    <div className="relative flex items-center justify-center overflow-hidden rounded-sm border border-bosco/10 bg-gradient-to-b from-lilla-chiaro/50 to-avorio p-6">
      <svg
        role="img"
        aria-label={label}
        viewBox={`0 0 ${w + 60} ${h + 50}`}
        className="h-auto w-full max-w-[260px]"
      >
        <defs>
          <radialGradient id="flameGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F3D9A4" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#F3D9A4" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx={w / 2 + 30} cy={h * 0.2} rx="34" ry="46" fill="url(#flameGlow)" />
        <path
          d={`M${w / 2 + 30} ${h * 0.2 - 22} C${w / 2 + 40} ${h * 0.2 - 4} ${w / 2 + 34} ${h * 0.2 + 6} ${w / 2 + 30} ${h * 0.2 + 10} C${w / 2 + 24} ${h * 0.2 + 5} ${w / 2 + 22} ${h * 0.2 - 6} ${w / 2 + 30} ${h * 0.2 - 22} Z`}
          fill="#C7A66B"
        />
        <g transform="translate(30, 24)">{body()}</g>
        <ellipse cx={w / 2 + 30} cy={h + 20} rx={w * 0.45} ry="6" fill="#203D32" opacity="0.12" />
        <text
          x={w / 2 + 30}
          y={h + 42}
          textAnchor="middle"
          fontSize="8"
          letterSpacing="2"
          fill="#6E746C"
          fontFamily="Georgia, serif"
        >
          {Math.round(height)} × {Math.round(width)} cm
        </text>
      </svg>
    </div>
  );
}
