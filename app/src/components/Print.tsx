import { useId } from "react";
export const prints = [
  "Tidal glow",
  "Alpine lake",
  "Old town",
  "Greenhouse",
  "Moon cabin",
  "Open road",
];
const skies = [
  ["#ee907b", "#ffe5b8"],
  ["#90bbd5", "#fff5d5"],
  ["#7cb8d0", "#fceacb"],
  ["#e4c79c", "#fbf3cf"],
  ["#282747", "#ac80a6"],
  ["#df8970", "#ffeac3"],
];
export function Print({ index }: { index: number }) {
  const id = useId();
  const [a, b] = skies[index] ?? skies[0];
  return (
    <svg aria-hidden viewBox="0 0 320 230" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <rect width="320" height="230" fill={"url(#" + id + ")"} />
      {index === 0 && (
        <>
          {[88, 65, 45].map((r) => (
            <circle
              key={r}
              cx="118"
              cy="135"
              r={r}
              fill="#fff2be"
              opacity={r === 45 ? 1 : 0.18}
            />
          ))}
          <path fill="#957a99" d="M0 137h320v93H0z" />
          {Array.from({ length: 19 }, (_, i) => (
            <rect
              key={i}
              x={90 + Math.sin(i * 8) * 20}
              y={140 + i * 4}
              width={62 - i * 2}
              height="2"
              fill="#ffd4ad"
            />
          ))}
          <path
            fill="#5a597c"
            d="M320 105q-35 9-52 32l-75 17h127M0 178q50 3 77 24l110 28H0"
          />
          <path
            fill="none"
            stroke="#70536a"
            strokeWidth="2"
            d="M184 58q10-1 14 6q4-10 15-10m0-19q6 0 10 5q3-7 10-7"
          />
        </>
      )}
      {index === 1 && (
        <>
          <circle cx="249" cy="48" r="23" fill="#fff5d1" />
          <path d="M0 138L78 43l62 82 72-59 108 74v60H0" fill="#95acc0" />
          <path d="M0 165L148 23l122 142" fill="#627c98" />
          <path fill="#f7faf8" d="M94 75l54-52 42 49-32-15-9 16-18-17z" />
          <path fill="#405969" d="M0 93l164 76 156-58v80H0" />
          <path fill="#90bfc0" d="M0 166h320v64H0z" />
          <path fill="#668e9e" d="M82 166l73 53 79-53" />
          <path
            stroke="#e7eeea"
            strokeWidth="3"
            d="M26 188h94m67-9h90m-160 23h76"
          />
        </>
      )}
      {index === 2 && (
        <>
          <circle cx="255" cy="45" r="27" fill="#fff4cf" />
          <path fill="#84a598" d="M0 109q60-74 160 0t160-20v110H0" />
          {[0, 1, 2, 3, 4].map((i) => (
            <g
              key={i}
              transform={
                "translate(" +
                (i * 68 - 8) +
                " " +
                (90 + Math.cos(i * 7) * 23) +
                ")"
              }
            >
              <rect
                width="68"
                height="134"
                fill={
                  ["#f4bc7f", "#fff1c6", "#d98d73", "#f9e0a2", "#e9a178"][i]
                }
              />
              <path fill="#aa5544" d="M-4 0l38-28L72 0" />
              {[12, 40].map((x) => (
                <path
                  key={x}
                  fill="#486479"
                  d={"M" + x + " 15h14v22h-14z m0 37h14v22h-14z"}
                />
              ))}
            </g>
          ))}
          <path fill="#b98f77" d="M0 191h320v39H0" />
          <g transform="translate(98 147)">
            <rect width="120" height="54" rx="10" fill="#efaf3e" />
            {[12, 38, 64, 90].map((x) => (
              <rect key={x} x={x} y="7" width="19" height="24" fill="#fff4ce" />
            ))}
            <circle cx="23" cy="54" r="9" fill="#41465a" />
            <circle cx="97" cy="54" r="9" fill="#41465a" />
          </g>
        </>
      )}
      {index === 3 && (
        <>
          <rect x="34" y="16" width="146" height="144" rx="72" fill="#fff7da" />
          <path stroke="#dec29f" strokeWidth="6" d="M107 16v143M34 88h146" />
          <ellipse cx="182" cy="213" rx="90" ry="9" fill="#d3aa81" />
          {[-57, -35, -13, 8, 34, 59].map((r, i) => (
            <path
              key={r}
              transform={"rotate(" + r + " 180 170)"}
              fill={i % 2 ? "#376551" : "#799869"}
              d="M180 170q-27-82 0-132q24 60 0 132"
            />
          ))}
          <path fill="#c26e4b" d="M135 148h90l-12 63h-66z" />
          <rect x="130" y="142" width="100" height="15" fill="#e58c63" />
        </>
      )}
      {index === 4 && (
        <>
          {Array.from({ length: 35 }, (_, i) => (
            <circle
              key={i}
              cx={(i * 107) % 320}
              cy={(i * 47) % 132}
              r={i % 3 === 0 ? 2 : 1}
              fill="#fff6d7"
            />
          ))}
          <circle cx="230" cy="55" r="28" fill="#fff4cc" />
          <path fill="#645379" d="M0 138Q90 97 170 160T320 128v102H0" />
          <path fill="#302f50" d="M0 200Q240 105 320 162v68H0" />
          <path fill="#24253d" d="M129 198v-44l39-30 39 30v44" />
          <path fill="#edbd99" d="M113 158l55-44 56 44-14 1-42-31-41 31" />
          <path fill="#ffd680" d="M141 161h15v14h-15zm37 0h15v14h-15z" />
          <path fill="#202139" d="M0 187q230-14 320 19v24H0" />
        </>
      )}
      {index === 5 && (
        <>
          <circle cx="159" cy="107" r="48" fill="#fff0c0" />
          <path fill="#ce7862" d="M0 93l90 40 70-6 160-42v145H0" />
          <path fill="#924e54" d="M0 126l100 28 220-22v98H0" />
          <path fill="#ffcb90" d="M157 129l-97 101h206L165 129z" />
          <path
            stroke="#fff8dc"
            strokeWidth="4"
            strokeDasharray="12 6"
            d="M160 140v90"
          />
        </>
      )}
    </svg>
  );
}
