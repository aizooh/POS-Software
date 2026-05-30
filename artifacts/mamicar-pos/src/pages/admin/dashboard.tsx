import { useGetDashboardStats, useGetLowStockItems } from "@workspace/api-client-react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Loader2, DollarSign, TrendingUp, AlertTriangle, Activity, Banknote, Smartphone } from "lucide-react";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: lowStock, isLoading: lowStockLoading } = useGetLowStockItems();

  if (statsLoading || lowStockLoading) {
    return (
      <AdminLayout>
        <div className="flex h-[50vh] items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
          <p className="text-muted-foreground mt-2">Overview of today's performance and alerts.</p>
        </div>

        {/* Row 1: Revenue overview */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="bg-card border-border">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Today's Revenue</CardTitle>
              <DollarSign className="w-4 h-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono text-primary">
                KSh {stats?.todayRevenue.toLocaleString() || 0}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {(stats?.cashCount ?? 0) + (stats?.mpesaCount ?? 0)} transaction{((stats?.cashCount ?? 0) + (stats?.mpesaCount ?? 0)) !== 1 ? "s" : ""} today
              </p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Today's Profit</CardTitle>
              <TrendingUp className="w-4 h-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono text-green-500">
                KSh {stats?.todayProfit.toLocaleString() || 0}
              </div>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Monthly Revenue</CardTitle>
              <Activity className="w-4 h-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono text-blue-500">
                KSh {stats?.monthlyRevenue.toLocaleString() || 0}
              </div>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Low Stock Items</CardTitle>
              <AlertTriangle className={`w-4 h-4 ${(stats?.lowStockCount || 0) > 0 ? 'text-primary' : 'text-muted-foreground'}`} />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold font-mono ${(stats?.lowStockCount || 0) > 0 ? 'text-primary' : 'text-foreground'}`}>
                {stats?.lowStockCount || 0}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Row 2: Payment method breakdown */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="bg-card border-border">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Cash Collections (Today)</CardTitle>
              <Banknote className="w-4 h-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-primary">
                KSh {(stats?.cashRevenue ?? 0).toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {stats?.cashCount ?? 0} cash transaction{(stats?.cashCount ?? 0) !== 1 ? "s" : ""}
              </p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">M-Pesa Collections (Today)</CardTitle>
              <Smartphone className="w-4 h-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-green-500">
                KSh {(stats?.mpesaRevenue ?? 0).toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {stats?.mpesaCount ?? 0} M-Pesa transaction{(stats?.mpesaCount ?? 0) !== 1 ? "s" : ""}
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Card className="col-span-4 bg-card border-border">
            <CardHeader>
              <CardTitle>Recent Transactions</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow className="border-border hover:bg-transparent">
                    <TableHead>Time</TableHead>
                    <TableHead>Attendant</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Ref</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats?.recentTransactions.map((tx) => (
                    <TableRow key={tx.id} className="border-border hover:bg-muted/50">
                      <TableCell>{format(new Date(tx.createdAt), 'HH:mm')}</TableCell>
                      <TableCell>{tx.attendantName}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={tx.paymentMethod === 'mpesa' ? 'border-green-500 text-green-500' : 'border-primary text-primary'}>
                          {tx.paymentMethod.toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">{tx.reference}</TableCell>
                      <TableCell className="text-right font-mono text-primary">KSh {tx.total.toLocaleString()}</TableCell>
                    </TableRow>
                  ))}
                  {stats?.recentTransactions.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground py-6">
                        No transactions today
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card className="col-span-3 bg-card border-border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-primary" />
                Low Stock Alert
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {lowStock?.map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-3 border border-border rounded-lg bg-background">
                    <div>
                      <p className="font-medium text-foreground">{item.name}</p>
                      <p className="text-xs text-muted-foreground">{item.category}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono font-bold text-primary">{item.quantity} left</p>
                      <p className="text-xs text-muted-foreground">Threshold: {item.lowStockThreshold}</p>
                    </div>
                  </div>
                ))}
                {lowStock?.length === 0 && (
                  <div className="text-center text-muted-foreground py-6">
                    All items are adequately stocked.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}
