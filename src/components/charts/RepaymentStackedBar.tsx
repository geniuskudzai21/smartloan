import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import type { RepaymentPerformance } from "@/lib/api/admin"

interface Props {
  data: RepaymentPerformance[]
  loading?: boolean
}

export function RepaymentStackedBar({ data, loading }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Repayment Performance</CardTitle>
        <CardDescription>Monthly repayment status breakdown</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="h-64 animate-pulse rounded-lg bg-muted" />
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                    fontSize: 12,
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: 11 }}
                  formatter={(value) => (
                    <span style={{ color: "hsl(var(--muted-foreground))" }}>{value}</span>
                  )}
                />
                <Bar
                  dataKey="onTime"
                  stackId="a"
                  fill="#22c55e"
                  name="On Time"
                  radius={[0, 0, 0, 0]}
                  animationDuration={1200}
                  animationEasing="ease-out"
                />
                <Bar
                  dataKey="overdue"
                  stackId="a"
                  fill="#ef4444"
                  name="Overdue"
                  animationDuration={1200}
                  animationEasing="ease-out"
                />
                <Bar
                  dataKey="pending"
                  stackId="a"
                  fill="#f59e0b"
                  name="Pending"
                  animationDuration={1200}
                  animationEasing="ease-out"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
