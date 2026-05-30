import Sidebar from "@/components/Sidebar";
import { useGetDashboardStats } from "@workspace/api-client-react";

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="bg-card border border-card-border rounded-lg p-5">
      <p className="text-[11px] font-mono uppercase tracking-widest text-muted-foreground mb-1">{label}</p>
      <p className="text-2xl font-bold text-foreground">{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1 font-mono">{sub}</p>}
    </div>
  );
}

export default function Dashboard() {
  const { data: stats, isLoading } = useGetDashboardStats();

  const fmt = (n?: number) =>
    `KSh ${(n ?? 0).toLocaleString("en-KE", { minimumFractionDigits: 0 })}`;

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 p-6 overflow-auto">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-foreground">Dashboard</h2>
          <p className="text-sm text-muted-foreground font-mono mt-0.5">
            {new Date().toLocaleDateString("en-KE", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
          </p>
        </div>

        {isLoading ? (
          <div className="text-muted-foreground text-sm font-mono">Loading...</div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <StatCard label="Today Revenue" value={fmt(stats?.todayRevenue)} />
              <StatCard label="Today Profit" value={fmt(stats?.todayProfit)} />
              <StatCard label="Monthly Revenue" value={fmt(stats?.monthlyRevenue)} />
              <StatCard
                label="Low Stock Items"
                value={String(stats?.lowStockCount ?? 0)}
                sub={stats?.lowStockCount ? "Needs restocking" : "All stocked up"}
              />
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-card border border-card-border rounded-lg p-5">
                <p className="text-[11px] font-mono uppercase tracking-widest text-muted-foreground mb-3">Today by Payment</p>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-foreground">Cash</span>
                    <div className="text-right">
                      <span className="text-sm font-semibold text-foreground">{fmt(stats?.cashRevenue)}</span>
                      <span className="text-xs text-muted-foreground font-mono ml-2">({stats?.cashCount ?? 0} txns)</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-foreground">M-Pesa</span>
                    <div className="text-right">
                      <span className="text-sm font-semibold text-foreground">{fmt(stats?.mpesaRevenue)}</span>
                      <span className="text-xs text-muted-foreground font-mono ml-2">({stats?.mpesaCount ?? 0} txns)</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-card border border-card-border rounded-lg p-5">
                <p className="text-[11px] font-mono uppercase tracking-widest text-muted-foreground mb-3">Total Transactions Today</p>
                <p className="text-3xl font-bold text-foreground">
                  {(stats?.cashCount ?? 0) + (stats?.mpesaCount ?? 0)}
                </p>
              </div>
            </div>

            <div className="bg-card border border-card-border rounded-lg">
              <div className="px-5 py-4 border-b border-card-border">
                <h3 className="text-sm font-semibold text-foreground">Recent Transactions</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left px-5 py-3 text-[11px] font-mono uppercase tracking-widest text-muted-foreground">Ref</th>
                      <th className="text-left px-5 py-3 text-[11px] font-mono uppercase tracking-widest text-muted-foreground">Attendant</th>
                      <th className="text-left px-5 py-3 text-[11px] font-mono uppercase tracking-widest text-muted-foreground">Method</th>
                      <th className="text-right px-5 py-3 text-[11px] font-mono uppercase tracking-widest text-muted-foreground">Total</th>
                      <th className="text-right px-5 py-3 text-[11px] font-mono uppercase tracking-widest text-muted-foreground">Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(stats?.recentTransactions ?? []).map((tx) => (
                      <tr key={tx.id} className="border-b border-border/50 hover:bg-muted/30">
                        <td className="px-5 py-3 font-mono text-xs text-muted-foreground">{tx.reference}</td>
                        <td className="px-5 py-3 text-foreground">{tx.attendantName}</td>
                        <td className="px-5 py-3">
                          <span className={`text-xs font-mono px-2 py-0.5 rounded ${tx.paymentMethod === "mpesa" ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"}`}>
                            {tx.paymentMethod.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right font-mono text-foreground">{fmt(tx.total)}</td>
                        <td className="px-5 py-3 text-right font-mono text-xs text-muted-foreground">
                          {new Date(tx.createdAt).toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" })}
                        </td>
                      </tr>
                    ))}
                    {(stats?.recentTransactions ?? []).length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-5 py-8 text-center text-muted-foreground text-sm font-mono">
                          No transactions yet today
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
