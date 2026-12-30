import type { FunnelStage } from '../../api/dashboard'
import { StageBadge } from '../../components/Badge'
import { Money } from '../../components/Money'
import { Panel } from '../../components/Panel'
import { isOpen, stageInfo } from '../../lib/stages'

export function SalesFunnel({ stages }: { stages: FunnelStage[] }) {
  const widest = stages[0]?.value_reached ?? 0
  if (!widest) {
    return (
      <Panel title="Sales funnel">
        <p className="grid h-40 place-items-center text-muted">No open or won deals to show.</p>
      </Panel>
    )
  }

  return (
    <Panel
      title="Sales funnel"
      note="Value of deals at each stage or further on. Lost deals are left out."
    >
      <ul className="mt-4 mb-3 grid gap-2.5" aria-label="Value reaching each stage">
        {stages.map(({ stage, value_reached }) => (
          <li key={stage} className="grid grid-cols-[92px_1fr_120px] items-center">
            <b className="font-semibold">{stageInfo(stage).name}</b>
            <span
              className={`h-6 rounded-lg ${stageInfo(stage).bar}`}
              style={{ width: `${(value_reached / widest) * 100}%` }}
            />
            <span className="text-right">
              <Money value={value_reached} />
            </span>
          </li>
        ))}
      </ul>
      <table className="w-full">
        <thead>
          <tr className="text-[13px] text-muted">
            <th className="py-2 text-left font-medium">Open stage</th>
            <th className="py-2 text-right font-medium">Deals</th>
            <th className="py-2 text-right font-medium">Value</th>
            <th className="py-2 text-right font-medium">Expected</th>
          </tr>
        </thead>
        <tbody>
          {stages
            .filter(({ stage }) => isOpen(stage))
            .map(({ stage, deal_count, value, expected_revenue }) => (
              <tr key={stage}>
                <td className="py-2">
                  <StageBadge stage={stage} />
                </td>
                <td className="figure py-2 text-right">{deal_count}</td>
                <td className="py-2 text-right">
                  <Money value={value} />
                </td>
                <td className="py-2 text-right">
                  <Money value={expected_revenue} />
                </td>
              </tr>
            ))}
        </tbody>
      </table>
    </Panel>
  )
}
