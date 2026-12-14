export default function AdminPreviewTrendChart({
  values,
  labels,
}: {
  values: number[];
  labels: string[];
}) {
  const chartTop = 14;
  const chartBottom = 160;
  const step = 700 / values.length;
  const points = values.map((value, index) => ({
    x: 38 + index * step + step / 2,
    y: chartBottom - (value / 100) * (chartBottom - chartTop),
  }));
  const line = points
    .map((point, index) => `${index === 0 ? "M" : "L"}${point.x},${point.y}`)
    .join(" ");
  const lastPoint = points[points.length - 1];
  const area = `${line} L${lastPoint.x},${chartBottom} L${points[0].x},${chartBottom} Z`;
  return (
    <div className="admin-preview-chart">
      <svg
        viewBox="0 0 770 196"
        role="img"
        aria-label="Illustrative monthly activity chart"
      >
        {[0, 1, 2, 3].map((row) => {
          const y = chartTop + row * ((chartBottom - chartTop) / 3);
          return (
            <g key={row}>
              <line
                x1="34"
                x2="748"
                y1={y}
                y2={y}
                className="admin-chart-grid-line"
              />
              <text
                x="4"
                y={y + 4}
              >{`${100 - row * 25}${row === 0 ? "%" : ""}`}</text>
            </g>
          );
        })}
        <path d={area} className="admin-chart-area" />
        {points.map((point, index) => (
          <rect
            key={labels[index]}
            x={point.x - 10}
            y={point.y}
            width="20"
            height={chartBottom - point.y}
            rx="5"
            className="admin-chart-bar"
          />
        ))}
        <path d={line} className="admin-chart-line" />
        {points.map((point, index) => (
          <circle
            key={`point-${labels[index]}`}
            cx={point.x}
            cy={point.y}
            r="3.5"
            className="admin-chart-dot"
          />
        ))}
        {labels.map((label, index) => (
          <text
            key={label}
            x={points[index].x}
            y={chartBottom + 17}
            textAnchor="middle"
          >
            {label}
          </text>
        ))}
      </svg>
    </div>
  );
}
