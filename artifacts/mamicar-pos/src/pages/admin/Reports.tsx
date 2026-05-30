import { useState } from "react";
import Sidebar from "@/components/Sidebar";
import { useGetReportSummary } from "@workspace/api-client-react";

export default function Reports() {
  const today = new Date().toISOString().slice(0, 10);
  const [filterType, setFilterType] = useState<"date" | "month">("date");
  const [dateValue, setDateValue] = useState(today);
  const [monthValue, setMonthValue] = useState(today.slice(0, 7));

  const params =
    filterType === "date" ? { date: dateValue } : { month: monthValue };

  const { data: report, isLoading } = useGetReportSummary({ params });

  const fmt = (n?: number) =>
    `KSh ${(n ?? 0).toLocaleString("en-KE", { minimumFractionDigits: 0 })}`;

  const inputClass = "bg-muted border border-border rounded-md px-3 py-1.5 text-sm text-foreground focus:outline-none focus:border-primary font-mono";

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 p-6 overflow-auto">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-foreground">Reports</h2>
          <p className="text-sm text-muted-foreground font-mono mt-0.5">Sales & revenue analysis</p>
        </div>

        <div className="flex items-center gap-3 mb-6">
          <div className="flex gap-1 p-1 bg-muted rounded-lg">
            {(["date", "month"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={`px-3 py-1.5 rounded-md text-sm font-medium capitalize transition-colors ${filterType === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                {t === "date" ? "Daily" : "Monthly"}
              </button>
            ))}
          </div>
          {filterType === "date" ? (
            <input type="date" value={dateValue} onChange={(e) => setDateValue(e.target.value)} className={inputClass} max={today} />
          ) : (
            <input type="month" value={monthValue} onChange={(e) => setMonthValue(e.target.value)} className={inputClass} max={today.slice(0, 7)} />
          )}
        </div>

        {isLoading ? (
          <div className="text-muted-foreground text-sm font-mono">Loading...</div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              {[
                { label: "Revenue", value: fmt(report?.revenue) },
                { label: "Profit", value: fmt(report?.profit) },
                { label: "Cash Transactions", value: String(report?.cashCount ?? 0) },
                { label: "M-Pesa Transactions", value: String(report?.mpesaCount ?? 0) },
              ].map((s) => (
                <div key={s.label} className="bg-card border border-card-border rounded-lg p-5">
                  <p className="text-[11px] font-mono uppercase tracking-widest text-muted-foreground mb-1">{s.label}</p>
                  <p className="text-2xl font-bold text-foreground">{s.value}</p>
                </div>
              ))}
            </div>

            <div className="bg-card border border-card-border rounded-lg overflow-x-auto">
              <div className="px-5 py-4 border-b border-card-border">
                <h3 className="text-sm font-semibold text-foreground">Transaction Log</h3>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    {["Reference", "Attendant", "Method", "Items", "Total", "Profit", "Time"].map((h) => (
                      <th key={h} className="text-left px-4 py-3 text-[11px] font-mono uppercase tracking-widest text-muted-foreground">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(report?.transactions ?? []).length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground text-sm font-mono">
                        No transactions found
                      </td>
                    </tr>
                  ) : (report?.transactions ?? []).map((tx) => (
                    <tr key={tx.id} className="border-b border-border/50 hover:bg-muted/20">
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{tx.reference}</td>
                      <td className="px-4 py-3 text-foreground">{tx.attendantName}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-mono px-2 py-0.5 rounded ${tx.paymentMethod === "mpesa" ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"}`}>
                          {tx.paymentMethod.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground font-mono">{tx.items.length} item(s)</td>
                      <td className="px-4 py-3 font-mono text-xs text-foreground">{fmt(tx.total)}</td>
                      <td className="px-4 py-3 font-mono text-xs text-green-500">{fmt(tx.profit)}</td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                        {new Date(tx.createdAt).toLocaleString("en-KE", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
