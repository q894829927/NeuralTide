import { sectorIcons } from './common'

// The chip, light shafts and sparks animate independently of the report values.
export function LaunchStage({ sector }: { sector: number }) {
  const Icon = sectorIcons[sector]
  return (
    <svg className="launch-stage" viewBox="0 0 320 202" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="beam" x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity="0" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".28" />
        </linearGradient>
        <linearGradient id="chip-top" x2=".85" y2="1">
          <stop stopColor="currentColor" />
          <stop offset=".42" stopColor="#285566" />
          <stop offset="1" stopColor="#0d2439" />
        </linearGradient>
        <pattern id="pins" width="7" height="8" patternUnits="userSpaceOnUse">
          <rect width="3" height="8" fill="#ecfffa" />
        </pattern>
      </defs>
      <g stroke="currentColor" opacity=".45">
        <path d="M0 158H73L109 140H210L244 157H320M280 119H241L196 142M37 120H80L134 147M66 184L144 145M255 184L175 145" />
        <path d="M11 166H84L152 132M229 146L248 151H314M77 114H92L115 127M239 113H226L201 128" />
      </g>
      <g fill="currentColor">
        <path d="M79 179h6v4h-6zM240 149h8v4h-8zM59 156h8v4h-8zM229 111h6v4h-6zM73 111h6v5h-6z" />
      </g>
      <path d="M55 140L160 97 265 140V149L160 196 55 149Z" fill="#081724" stroke="currentColor" />
      <path d="M55 140L160 95 265 140 160 186Z" fill="#164051" stroke="currentColor" />
      <path d="M70 140L160 102 250 140 160 179Z" fill="#092432" stroke="currentColor" />
      <path d="M96 139L160 113 224 139 160 167Z" fill="currentColor" opacity=".35" />
      <g className="stage-beam" fill="url(#beam)">
        <path d="M36 0H284L224 139 160 167 96 139Z" />
        <path d="M85 0H120L147 156 112 142ZM210 0H250L205 145 181 156Z" />
        <path d="M155 0H166V164H155Z" opacity=".7" />
      </g>
      <g className="stage-chip">
        {[18, 9, 0].map((y) => (
          <g key={y} transform={'translate(0,' + y + ')'}>
            <path d="M88 75L160 42 232 75V83L160 117 88 83Z" stroke="currentColor" fill="#071827" />
            <path d="M88 75L160 42 232 75 160 109Z" fill="url(#chip-top)" stroke="currentColor" />
            <path d="M100 83L152 107V111L100 87ZM169 107L220 83V87L169 111Z" fill="url(#pins)" />
            <path d="M88 76L160 110 232 76" stroke="#ffc279" strokeWidth="1.7" />
          </g>
        ))}
        <path d="M102 75L160 49 218 75 160 101Z" stroke="currentColor" />
        <path d="M117 73L160 52 203 73V79L160 99 117 79Z" fill="currentColor" />
        <path d="M117 73L160 52 203 73 160 93Z" fill="#0d2c3d" stroke="#e8ffff" />
        <g transform="translate(142 60) scale(1.5 1)">
          <Icon size={24} color="#eeffff" strokeWidth={2.5} />
        </g>
      </g>
      <g className="stage-pixels" fill="currentColor">
        {[
          [57, 84],
          [111, 36],
          [149, 21],
          [215, 51],
          [250, 73],
          [196, 14],
          [89, 57],
          [66, 112],
          [233, 98],
          [257, 26],
        ].map(([x, y], i) => (
          <path
            key={x}
            transform={'translate(' + x + ' ' + y + ')'}
            d={i % 3 ? 'M0 0h4v4H0Z' : 'M0 -5h2v4h4v2H2v4H0V1h-4v-2h4Z'}
          />
        ))}
      </g>
    </svg>
  )
}
