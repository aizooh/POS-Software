import { useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { useGetReportSummary } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { format } from "date-fns";
import { Loader2, DollarSign, TrendingUp, Calendar, CalendarDays } from "lucide-react";

export default function Reports() {
  const [view, setView] = useState<'daily' | 'monthly'>('daily');
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [month, setMonth] = useState(format(new Date(), 'yyyy-MM'));

  const params = view === 'daily' ? { date } : { month };
  
  const { data: report, isLoading } = useGetReportSummary(params, {
    query: { keepPreviousData: true }
  });

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Reports</h2>
            <p className="text-muted-foreground mt-1">Financial summary and transaction history.</p>
          </div>
          <div className="flex items-center gap-4 bg-card p-1 rounded-lg border border-border">
            <Button 
              variant={view === 'daily' ? 'default' : 'ghost'} 
              size="sm" 
              onClick={() => setView('daily')}
              className={view === 'daily' ? 'bg-primary text-white' : 'text-muted-foreground hover:text-foreground'}
            >
              Daily
            </Button>
            <Button 
              variant={view === 'monthly' ? 'default' : 'ghost'} 
              size="sm" 
              onClick={() => setView('monthly')}
              className={view === 'monthly' ? 'bg-primary text-white' : 'text-muted-foreground hover:text-foreground'}
            >
              Monthly
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {view === 'daily' ? (
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-muted-foreground" />
              <Input 
                type="date" 
                value={date} 
                onChange={(e) => setDate(e.target.value)} 
                className="bg-card border-border w-auto font-mono"
              />
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-muted-foreground" />
              <Input 
                type="month" 
                value={month} 
                onChange={(e) => setMonth(e.target.value)} 
                className="bg-card border-border w-auto font-mono"
              />
            </div>
          )}
        </div>

        {isLoading && !report ? (
          <div className="flex h-32 items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Card className="bg-card border-border">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Revenue</CardTitle>
                  <DollarSign className="w-4 h-4 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold font-mono text-primary">
                    KSh {report?.revenue?.toLocaleString() || 0}
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-card border-border">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Profit</CardTitle>
                  <TrendingUp className="w-4 h-4 text-green-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold font-mono text-green-500">
                    KSh {report?.profit?.toLocaleString() || 0}
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-card border-border">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">M-Pesa Sales</CardTitle>
                  <Badge variant="outline" className="border-green-500 text-green-500">MPESA</Badge>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold font-mono text-foreground">
                    {report?.mpesaCount || 0}
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-card border-border">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Cash Sales</CardTitle>
                  <Badge variant="outline" className="border-primary text-primary">CASH</Badge>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold font-mono text-foreground">
                    {report?.cashCount || 0}
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle>Transactions</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow className="border-border hover:bg-transparent">
                      <TableHead>Date & Time</TableHead>
                      <TableHead>Attendant</TableHead>
                      <TableHead>Items</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead>Ref</TableHead>
                      <TableHead className="text-right">Total (KSh)</TableHead>
                      <TableHead className="text-right">Profit (KSh)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {report?.transactions.map((tx) => (
                      <TableRow key={tx.id} className="border-border hover:bg-muted/50">
                        <TableCell className="text-muted-foreground font-mono text-sm">
                          {format(new Date(tx.createdAt), view === 'daily' ? 'HH:mm' : 'MMM d, HH:mm')}
                        </TableCell>
                        <TableCell>{tx.attendantName}</TableCell>
                        <TableCell className="max-w-[200px] truncate text-muted-foreground text-sm" title={tx.items.map(i => i.itemName).join(", ")}>
                          {tx.items.map(i => i.itemName).join(", ")}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={tx.paymentMethod === 'mpesa' ? 'border-green-500 text-green-500' : 'border-primary text-primary'}>
                            {tx.paymentMethod.toUpperCase()}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">{tx.reference}</TableCell>
                        <TableCell className="text-right font-mono text-primary font-bold">{tx.total.toLocaleString()}</TableCell>
                        <TableCell className="text-right font-mono text-green-500">{tx.profit.toLocaleString()}</TableCell>
                      </TableRow>
                    ))}
                    {report?.transactions.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                          No transactions found for this period.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                  {report && report.transactions.length > 0 && (
                    <TableFooter className="bg-muted/50 border-t border-border">
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={5} className="text-right font-bold">TOTALS</TableCell>
                        <TableCell className="text-right font-mono text-primary font-bold text-lg">{report.revenue.toLocaleString()}</TableCell>
                        <TableCell className="text-right font-mono text-green-500 font-bold text-lg">{report.profit.toLocaleString()}</TableCell>
                      </TableRow>
                    </TableFooter>
                  )}
                </Table>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
