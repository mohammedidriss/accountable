import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { ReactElement } from 'react'
import type { MonthWon } from '../../api/dashboard'
import { Panel } from '../../components/Panel'
import { formatMonth, formatMonthYear } from '../../lib/dates'
import { formatMoney } from '../../lib/money'
import { count } from '../../lib/text'

const color = (name: string) => `var(--color-${name})`
const tick = { fill: color('muted'), fontSize: 12 }
const figureTick = { ...tick, fontFamily: 'var(--font-mono)' }
const monthAxis = {
  dataKey: 'month',
  tickFormatter: formatMonth,
  tick,
  tickLine: false,
  axisLine: false,
  interval: 0 as const,
  tickMargin: 8,
}

/** 25000 as '25k', with the unit in the axis title. */
function shortDollars(value: number) {
  if (value >= 1_000_000) return `${value / 1_000_000}m`
  return value >= 1_000 ? `${value / 1_000}k` : String(value)
}

type ChartProps = {
  title: string
  months: MonthWon[]
  /** What one month's figure says, in the tooltip and to screen readers. */
  describe: (month: MonthWon) => string
  height: number
  children: ReactElement
}

function Chart({ title, months, describe, height, children }: ChartProps) {
  const empty = months.every((month) => month.deal_count === 0)
  return (
    <Panel title={title} note="Last 12 months">
      {empty ? (
        <p className="grid h-40 place-items-center text-muted">
          No deals won in the last 12 months.
        </p>
      ) : (
        <>
          <div className="mt-3.5" aria-hidden>
            <ResponsiveContainer width="100%" height={height}>
              {children}
            </ResponsiveContainer>
          </div>
          <ul className="sr-only">
            {months.map((month) => (
              <li key={month.month}>
                {formatMonthYear(month.month)}: {describe(month)}
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  )
}

type TooltipProps = {
  active?: boolean
  payload?: readonly { payload?: MonthWon }[]
  describe: (month: MonthWon) => string
}

function MonthTooltip({ active, payload, describe }: TooltipProps) {
  const month = payload?.[0]?.payload
  if (!active || !month) return null
  return (
    <div className="rounded-[10px] bg-midnight px-3 py-1.5 text-[13px] font-medium text-panel">
      {formatMonthYear(month.month)}: <span className="figure">{describe(month)}</span>
    </div>
  )
}

const revenue = (month: MonthWon) => formatMoney(month.revenue)
const dealsWon = (month: MonthWon) => count(month.deal_count, 'deal')

export function RevenueChart({ months }: { months: MonthWon[] }) {
  return (
    <Chart title="Revenue won per month" months={months} describe={revenue} height={330}>
      <AreaChart
        accessibilityLayer={false}
        data={months}
        margin={{ top: 28, right: 16, bottom: 0, left: 4 }}
      >
        <defs>
          <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color('sea-green')} stopOpacity={0.32} />
            <stop offset="100%" stopColor={color('sea-green')} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke={color('line')} />
        <XAxis {...monthAxis} padding={{ left: 12, right: 12 }} />
        <YAxis
          tick={figureTick}
          tickFormatter={shortDollars}
          tickLine={false}
          axisLine={false}
          width={52}
          label={{ value: 'USD', position: 'top', offset: 14, dx: 12, ...tick }}
        />
        <Tooltip
          content={<MonthTooltip describe={revenue} />}
          cursor={{ stroke: color('lost-pale'), strokeWidth: 2 }}
        />
        <Area
          dataKey="revenue"
          type="linear"
          stroke={color('sea-green')}
          strokeWidth={3.5}
          strokeLinejoin="round"
          fill="url(#revenue-fill)"
          dot={{ r: 4, fill: color('panel'), fillOpacity: 1, strokeWidth: 2.5 }}
          activeDot={{ r: 6, fill: color('midnight'), stroke: color('panel'), strokeWidth: 3 }}
          animationDuration={500}
        />
      </AreaChart>
    </Chart>
  )
}

export function DealsWonChart({ months }: { months: MonthWon[] }) {
  return (
    <Chart title="Deals won per month" months={months} describe={dealsWon} height={286}>
      <BarChart
        accessibilityLayer={false}
        data={months}
        margin={{ top: 24, right: 0, bottom: 0, left: 0 }}
        barCategoryGap="19%"
      >
        <XAxis {...monthAxis} />
        <YAxis hide allowDecimals={false} />
        <Tooltip
          content={<MonthTooltip describe={dealsWon} />}
          cursor={{ fill: color('page'), radius: 8 }}
        />
        <Bar dataKey="deal_count" fill={color('cerulean')} radius={6} animationDuration={500}>
          <LabelList
            dataKey="deal_count"
            position="top"
            formatter={(value) => value || ''}
            style={{ ...figureTick, fontSize: 13, fontWeight: 600, fill: color('midnight') }}
          />
        </Bar>
      </BarChart>
    </Chart>
  )
}
