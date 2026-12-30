import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useDashboard } from '../../api/dashboard'
import { Button } from '../../components/Button'
import { Loaded } from '../../components/Loaded'
import { Page } from '../../components/Page'
import { formatLongDate, useToday } from '../../lib/dates'
import { DealForm } from '../deals/DealForm'
import { Figures } from './Figures'
import { FollowUps } from './FollowUps'
import { DealsWonChart, RevenueChart } from './MonthlyCharts'
import { RecentActivity } from './RecentActivity'
import { SalesFunnel } from './SalesFunnel'

/** Design C, "Working day": what needs doing next is on the left, how sales are going on the right. */
export function DashboardPage() {
  const [adding, setAdding] = useState(false)

  return (
    <Page
      title="Dashboard"
      subtitle={formatLongDate(useToday())}
      actions={
        <Button icon={Plus} onClick={() => setAdding(true)}>
          Add deal
        </Button>
      }
    >
      <Loaded query={useDashboard()}>
        {(figures) => (
          <div className="grid grid-cols-[440px_1fr] items-start gap-5">
            <div className="grid gap-5">
              <FollowUps entries={figures.follow_ups} />
              <RecentActivity entries={figures.recent_activity} />
            </div>
            <div className="grid min-w-0 gap-5">
              <Figures figures={figures} />
              <RevenueChart months={figures.won_by_month} />
              <DealsWonChart months={figures.won_by_month} />
              <SalesFunnel stages={figures.funnel} />
            </div>
          </div>
        )}
      </Loaded>
      {adding && <DealForm onClose={() => setAdding(false)} />}
    </Page>
  )
}
