interface DonutChartProps {
  protein: number
  vegetables: number
  carbs: number
  kcal: number | null
  size?: number
}

export function DonutChart({ protein, vegetables, carbs, kcal, size = 96 }: DonutChartProps) {
  const r = 38
  const cx = 50
  const cy = 50
  const C = 2 * Math.PI * r
  const sw = 16
  const total = protein + vegetables + carbs

  const segments = [
    { pct: protein, color: '#00C6BD', prev: 0 },
    { pct: vegetables, color: '#A37F71', prev: protein },
    { pct: carbs, color: '#F9F6F0', prev: protein + vegetables },
  ]

  return (
    <svg viewBox="0 0 100 100" width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#2D2D2D" strokeWidth={sw} />
      {total === 0 ? (
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#383838" strokeWidth={sw} />
      ) : (
        segments.map(({ pct, color, prev }) => {
          if (pct === 0) return null
          const len = (pct / 100) * C
          return (
            <circle
              key={color}
              cx={cx} cy={cy} r={r}
              fill="none"
              stroke={color}
              strokeWidth={sw}
              strokeDasharray={`${len} ${C - len}`}
              strokeDashoffset={C * (1 - prev / 100)}
            />
          )
        })
      )}
      <g style={{ transform: 'rotate(90deg)', transformOrigin: '50px 50px' }}>
        {kcal !== null ? (
          <>
            <text x={cx} y={46} textAnchor="middle" fill="#F9F6F0" fontSize="14" fontWeight="bold">{kcal}</text>
            <text x={cx} y={57} textAnchor="middle" fill="#F9F6F0" fontSize="7" opacity="0.5">kcal</text>
          </>
        ) : (
          <text x={cx} y={52} textAnchor="middle" fill="#F9F6F0" fontSize="8" opacity="0.3">—</text>
        )}
      </g>
    </svg>
  )
}
