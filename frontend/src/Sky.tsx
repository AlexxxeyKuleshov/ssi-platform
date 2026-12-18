function CloudBank({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        d="M0 70h12V58h16V45h26V26h14V12h19V4h34v9h17v13h10v13h26v10h15v14h24v10H0Z"
        fill="#b0d7ff"
      />
      <path
        d="M0 65h12V53h16V40h26V21h14V7h19V0h34v9h17v13h10v13h26v10h15v14h24v8H0Z"
        fill="white"
      />
      <path
        d="M23 67v-8h22v-8h28v6h32V46h14V33h13V23h12v12h30v10h15v14h24v8Z"
        fill="#e1f2ff"
      />
    </g>
  );
}
function Block({
  x,
  y,
  w,
  h,
  top,
  left,
  right,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  top: string;
  left: string;
  right: string;
}) {
  return (
    <g
      transform={`translate(${x} ${y})`}
      stroke="#103b9f"
      strokeWidth="2"
      strokeLinejoin="round"
    >
      <path fill={left} d={`M-${w} 0l${w} ${w / 2}v${h}l-${w} -${w / 2}Z`} />
      <path fill={right} d={`M${w} 0L0 ${w / 2}v${h}l${w} -${w / 2}Z`} />
      <path fill={top} d={`M-${w} 0L0 -${w / 2}L${w} 0L0 ${w / 2}Z`} />
    </g>
  );
}
const blue = { top: "#56adff", left: "#1174ff", right: "#0445cc" };
const ice = { top: "#f8feff", left: "#b8dcff", right: "#78afff" };
function Node({ x, y, type }: { x: number; y: number; type: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse
        cy="53"
        rx="72"
        ry="15"
        fill="#297eff"
        opacity=".14"
        filter="url(#blur)"
      />
      <Block x={0} y={5} w={76} h={10} {...blue} />
      <Block x={0} y={0} w={76} h={8} {...ice} />
      {type === 0 ? (
        [0, -19, -38].map((y) => (
          <g
            key={y}
            transform={`translate(0 ${y - 18})`}
            stroke="#143f9f"
            strokeWidth="2"
          >
            <path d="M-39 0v16a39 15 0 0 0 78 0V0" fill="url(#db)" />
            <ellipse rx="39" ry="15" fill="#66ceff" />
            <path d="M-25 16l7 2" stroke="#90ffec" strokeWidth="4" />
          </g>
        ))
      ) : (
        <g>
          <Block x={0} y={-54} w={48} h={54} {...blue} />
          <path d="M-25 -65l48 24v19l8 -4v-19l-48 -24Z" fill="#c6faff" />
          <path
            d="M-36 -30l9 12 -9 3m14 4l12 6"
            fill="none"
            stroke="white"
            strokeWidth="4"
          />
        </g>
      )}
    </g>
  );
}
export function Sky({ login = false }: { login?: boolean } = {}) {
  return (
    <svg
      className="sky"
      aria-hidden="true"
      viewBox="0 0 1440 390"
      preserveAspectRatio="xMidYMax meet"
    >
      <defs>
        <filter id="blur">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <linearGradient id="db">
          <stop stopColor="#0d70ee" />
          <stop offset=".32" stopColor="#239eff" />
          <stop offset=".7" stopColor="#0762f6" />
          <stop offset="1" stopColor="#043da9" />
        </linearGradient>
        <pattern id="grid" width="60" height="30" patternUnits="userSpaceOnUse">
          <path
            d="M0 0L60 30M60 0L0 30"
            stroke="#6fb2ff"
            opacity=".36"
            fill="none"
          />
        </pattern>
      </defs>
      <CloudBank x={-82} y={25} s={1.42} />
      <CloudBank x={186} y={114} s={0.59} />
      <CloudBank x={1160} y={44} s={0.82} />
      <CloudBank x={1335} y={104} s={1.4} />
      <CloudBank x={995} y={128} s={0.42} />
      <CloudBank x={365} y={76} s={0.38} />
      <path fill="url(#grid)" d="M0 390V280L720 112L1440 280V390Z" />
      {[0, 1].map((i) => (
        <g key={i} transform={i ? "translate(1440) scale(-1 1)" : ""}>
          <path
            d="M720 268L557 187L450 240L328 179L168 259"
            fill="none"
            stroke="#2682ff"
            strokeWidth="3"
            strokeDasharray="7 7"
          />
          {[
            [557, 187],
            [328, 179],
          ].map(([x, y]) => (
            <circle
              key={x}
              cx={x}
              cy={y}
              r="6"
              fill="white"
              stroke="#1468ff"
              strokeWidth="3"
            />
          ))}
          <CloudBank x={-125} y={180} s={2.25} />
          <CloudBank x={167} y={272} s={1.4} />
        </g>
      ))}
      <Node x={login ? 260 : 440} y={222} type={0} />
      {!login && <Node x={1000} y={222} type={1} />}
      <g transform={login ? "translate(610 50) scale(.8)" : undefined}>
        <ellipse
          cx="720"
          cy="324"
          rx="130"
          ry="19"
          fill="#1976ff"
          opacity=".24"
          filter="url(#blur)"
        />
        <Block x={720} y={252} w={138} h={14} {...blue} />
        <Block x={720} y={241} w={138} h={14} {...ice} />
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(720 ${205 - i * 43})`}>
            <Block
              x={0}
              y={3}
              w={93}
              h={39}
              top="#167bff"
              left="#52f4ff"
              right="#04aaff"
            />
            <Block x={0} y={0} w={99} h={35} {...blue} top="#83cdff" />
            <g transform="translate(0 49.5) skewY(26.565)">
              <rect
                x="-89"
                y="7"
                width="78"
                height="21"
                rx="4"
                fill="#07369d"
              />
              {[0, 1, 2].map((j) => (
                <circle
                  key={j}
                  cx={-79 + j * 10}
                  cy="17"
                  r="3"
                  fill={j === 0 ? "#64ffc3" : "#95dbff"}
                />
              ))}
              <rect x="-44" y="15" width="25" height="4" fill="#6fbfff" />
            </g>
            <g transform="translate(0 49.5) skewY(-26.565)">
              {Array.from({ length: 10 }, (_, j) => (
                <rect
                  key={j}
                  x={16 + j * 7}
                  y="8"
                  width="3"
                  height="19"
                  rx="1"
                  fill="#002d97"
                />
              ))}
            </g>
          </g>
        ))}
        <path d="M685 119l35 -18 35 18 -35 18Z" fill="#fff" />
        <path
          d="M685 128l35 18 35 -18"
          fill="none"
          stroke="white"
          strokeWidth="5"
        />
      </g>
      {[
        [254, 67],
        [340, 224],
        [531, 119],
        [597, 260],
        [1110, 174],
        [905, 92],
        [1147, 250],
        [821, 161],
        [184, 171],
        [1304, 162],
      ].map(([x, y]) => (
        <path
          key={x}
          transform={`translate(${x} ${y})`}
          fill="#408fff"
          d="M-8 -2H-2V-8H2V-2H8V2H2V8H-2V2H-8Z"
        />
      ))}
      <CloudBank x={-100} y={304} s={2} />
      <CloudBank x={1120} y={316} s={2} />
    </svg>
  );
}
