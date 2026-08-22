import { BarList } from '../components/dashboard/BarList'
import { GrowthChart } from '../components/dashboard/GrowthChart'
import { Card } from '../components/ui/Card'
import { buildAnalytics } from '../utils/analytics'

export function Analytics({ customers }) {
  const analytics = buildAnalytics(customers)

  return (
    <div className="grid gap-5">
      <div>
        <h1 className="text-2xl font-black tracking-normal text-[#18181B]">Analytics</h1>
        <p className="mt-1 text-sm font-semibold text-[#71717A]">Customer intelligence for future campaigns and showroom planning.</p>
      </div>

      <Card className="p-5">
        <h2 className="mb-5 text-lg font-black text-[#18181B]">Customer Growth</h2>
        <GrowthChart points={analytics.growthPoints} />
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-5 text-lg font-black text-[#18181B]">Age Groups</h2>
          <BarList items={analytics.ageGroups} />
        </Card>
        <Card className="p-5">
          <h2 className="mb-5 text-lg font-black text-[#18181B]">Top Cities</h2>
          {analytics.cityStats.length ? (
            <BarList items={analytics.cityStats} />
          ) : (
            <p className="rounded-lg border border-[#E4E4E7] bg-zinc-50 p-4 text-sm font-semibold text-[#71717A]">
              City analytics will appear after customers are saved.
            </p>
          )}
        </Card>
      </div>
    </div>
  )
}
