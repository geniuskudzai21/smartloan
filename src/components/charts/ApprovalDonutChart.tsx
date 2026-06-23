import { useState } from "react"
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import type { StatusDistribution } from "@/lib/api/admin"

interface Props {
  data: StatusDistribution[]
  loading?: boolean
  total: number
}

export function ApprovalDonutChart({ data, loading, total }: Props) {
  const [hoveredIndex, setHoveredIndex] = useState<number | undefined>(undefined)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Approval vs Rejection Rate</CardTitle>
        <CardDescription>Application status distribution</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="h-64 animate-pulse rounded-lg bg-muted" />
        ) : (
          <div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    dataKey="value"
                    nameKey="name"
                    animationDuration={1200}
                    animationEasing="ease-out"
                    onMouseEnter={(_, index) => setHoveredIndex(index)}
                    onMouseLeave={() => setHoveredIndex(undefined)}
                  >
                    <text x="50%" y="47%" textAnchor="middle" dominantBaseline="middle">
                      <tspan
                        x="50%"
                        dy="-8"
                        style={{ fontSize: 24, fontWeight: 700, fill: "hsl(var(--foreground))" }}
                      >
                        {total}
                      </tspan>
                      <tspan
                        x="50%"
                        dy="18"
                        style={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                      >
                        Total
                      </tspan>
                    </text>
                    {data.map((entry, i) => (
                      <Cell
                        key={i}
                        fill={entry.color}
                        opacity={hoveredIndex !== undefined && hoveredIndex !== i ? 0.5 : 1}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      fontSize: 12,
                    }}
                    formatter={(value: unknown) => [
                      `${value} (${total > 0 ? Math.round((Number(value) / total) * 100) : 0}%)`,
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 flex flex-wrap justify-center gap-4">
              {data.map((entry) => (
                <div key={entry.name} className="flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: entry.color }}
                  />
                  <span className="text-xs text-muted-foreground">{entry.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
