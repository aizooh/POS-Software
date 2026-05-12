import { useState, useEffect, useRef } from "react";
import { 
  useListProducts, 
  useListServices, 
  useCreateTransaction, 
  useInitiateMpesa,
  useGetMpesaStatus,
  getGetMpesaStatusQueryKey,
  getListProductsQueryKey
} from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/hooks/use-toast";
import { 
  ShoppingCart, 
  Package, 
  MonitorSmartphone, 
  Minus, 
  Plus as PlusIcon, 
  Trash2, 
  LogOut,
  Loader2,
  CheckCircle2,
  XCircle,
  Printer
} from "lucide-react";
import type { 
  Product, 
  Service, 
  TransactionItemInput,
  TransactionInputPaymentMethod,
  TransactionItemInputItemType,
  MpesaStatusResponseStatus
} from "@workspace/api-client-react/src/generated/api.schemas";

interface CartItem extends TransactionItemInput {
  maxQuantity?: number;
  isService?: boolean;
}

export default function POS() {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  
  const [time, setTime] = useState(new Date());
  
  // Data Fetching
  const { data: products } = useListProducts(undefined, {
    query: { refetchInterval: 60000 }
  });
  const { data: services } = useListServices();
  
  const createTransaction = useCreateTransaction();
  const initiateMpesa = useInitiateMpesa();
  
  // Cart State
  const [cart, setCart] = useState<CartItem[]>([]);
  
  // Checkout Modals State
  const [isCashModalOpen, setIsCashModalOpen] = useState(false);
  const [isMpesaModalOpen, setIsMpesaModalOpen] = useState(false);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [lastTxId, setLastTxId] = useState<string>("");
  
  // Cash Payment State
  const [tenderedAmount, setTenderedAmount] = useState("");
  
  // M-Pesa State
  const [mpesaPhone, setMpesaPhone] = useState("07");
  const [mpesaStage, setMpesaStage] = useState<1 | 2 | 3 | 4>(1); // 1: input, 2: sending, 3: waiting, 4: result
  const [mpesaResult, setMpesaResult] = useState<'success' | 'failed' | null>(null);
  const [mpesaRef, setMpesaRef] = useState("");
  const [countdown, setCountdown] = useState(30);
  const [checkoutRequestId, setCheckoutRequestId] = useState<string | null>(null);

  // Time tick
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // M-Pesa Polling
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (mpesaStage === 3 && checkoutRequestId) {
      pollIntervalRef.current = setInterval(async () => {
        try {
          const res = await queryClient.fetchQuery({
            queryKey: getGetMpesaStatusQueryKey(checkoutRequestId),
            queryFn: () => fetch(`/api/mpesa/status/${checkoutRequestId}`).then(r => r.json())
            // In a real app we'd use the generated fetchFn if exported directly, 
            // but for polling it's easier to hit the endpoint directly or use the hook
          });

          if (res.status === 'completed') {
            clearInterval(pollIntervalRef.current!);
            setMpesaRef(res.mpesaRef || "MPESA123");
            setMpesaResult('success');
            setMpesaStage(4);
          } else if (res.status === 'failed') {
            clearInterval(pollIntervalRef.current!);
            setMpesaResult('failed');
            setMpesaStage(4);
          }
        } catch (e) {
          console.error("Polling error", e);
        }
      }, 3000);

      const countdownTimer = setInterval(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            clearInterval(pollIntervalRef.current!);
            clearInterval(countdownTimer);
            setMpesaResult('failed');
            setMpesaStage(4);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => {
        if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
        clearInterval(countdownTimer);
      };
    }
  }, [mpesaStage, checkoutRequestId, queryClient]);


  // Computed Cart Totals
  const subtotal = cart.reduce((acc, item) => acc + item.subtotal, 0);
  const total = subtotal; // Assuming no tax/discount logic here
  const profit = cart.reduce((acc, item) => {
    const cost = (item.buyingPrice || 0) * item.quantity;
    return acc + (item.subtotal - cost);
  }, 0);

  const tendered = Number(tenderedAmount) || 0;
  const change = tendered - total;

  // Handlers
  const addToCart = (item: Product | Service, type: 'product' | 'service') => {
    setCart(prev => {
      const existing = prev.find(i => i.itemId === item.id && i.itemType === type);
      
      const maxQty = type === 'product' ? (item as Product).quantity : undefined;
      const unitPrice = type === 'product' ? (item as Product).sellingPrice : (item as Service).pricePerUnit;
      const buyingPrice = type === 'product' ? (item as Product).buyingPrice : 0;

      if (existing) {
        if (maxQty !== undefined && existing.quantity >= maxQty) return prev; // Cannot add more than stock
        
        return prev.map(i => i.itemId === item.id && i.itemType === type 
          ? { 
              ...i, 
              quantity: i.quantity + 1, 
              subtotal: (i.quantity + 1) * unitPrice 
            } 
          : i
        );
      }

      if (maxQty !== undefined && maxQty <= 0) return prev;

      return [...prev, {
        itemType: type,
        itemId: item.id,
        itemName: item.name,
        quantity: 1,
        unitPrice,
        buyingPrice,
        subtotal: unitPrice,
        maxQuantity: maxQty,
        isService: type === 'service'
      }];
    });
  };

  const updateQuantity = (index: number, delta: number) => {
    setCart(prev => {
      const newCart = [...prev];
      const item = newCart[index];
      
      const newQty = item.quantity + delta;
      if (newQty <= 0) {
        return newCart.filter((_, i) => i !== index);
      }
      
      if (item.maxQuantity !== undefined && newQty > item.maxQuantity) {
        return prev;
      }
      
      item.quantity = newQty;
      item.subtotal = item.quantity * item.unitPrice;
      return newCart;
    });
  };

  const removeItem = (index: number) => {
    setCart(prev => prev.filter((_, i) => i !== index));
  };

  const clearCart = () => {
    if (confirm("Are you sure you want to clear the current sale?")) {
      setCart([]);
    }
  };

  const finalizeTransaction = (method: 'cash' | 'mpesa') => {
    if (!user) return;
    
    createTransaction.mutate({
      data: {
        attendantId: user.id,
        paymentMethod: method,
        subtotal,
        total,
        profit,
        items: cart.map(i => ({
          itemType: i.itemType,
          itemId: i.itemId,
          itemName: i.itemName,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          buyingPrice: i.buyingPrice,
          subtotal: i.subtotal
        })),
        mpesaRef: method === 'mpesa' ? mpesaRef : null,
        mpesaPhone: method === 'mpesa' ? mpesaPhone : null,
      }
    }, {
      onSuccess: (tx) => {
        setLastTxId(tx.reference);
        toast({ title: "Sale completed successfully!" });
        setCart([]);
        setIsCashModalOpen(false);
        setIsMpesaModalOpen(false);
        setIsReceiptModalOpen(true);
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
      },
      onError: () => {
        toast({ title: "Failed to record transaction", variant: "destructive" });
      }
    });
  };

  const startMpesa = () => {
    if (!user) return;
    setMpesaStage(2);
    
    initiateMpesa.mutate({
      data: {
        phone: mpesaPhone,
        amount: total,
        attendantId: user.id,
        transactionItems: cart.map(i => ({
          itemType: i.itemType,
          itemId: i.itemId,
          itemName: i.itemName,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          buyingPrice: i.buyingPrice,
          subtotal: i.subtotal
        })),
        subtotal,
        profit
      }
    }, {
      onSuccess: (data) => {
        setCheckoutRequestId(data.checkoutRequestId);
        setMpesaStage(3);
        setCountdown(30);
      },
      onError: () => {
        setMpesaResult('failed');
        setMpesaStage(4);
      }
    });
  };

  const printReceipt = () => {
    window.print();
  };

  if (!user) return null;

  return (
    <div className="flex h-screen bg-background overflow-hidden text-foreground">
      {/* LEFT PANEL */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-border bg-card flex items-center justify-between px-6 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary text-white flex items-center justify-center font-bold rounded">
              M
            </div>
            <span className="font-bold tracking-widest">MAMICAR POS</span>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="text-right">
              <p className="text-sm font-medium">{user.name}</p>
              <p className="text-xs text-muted-foreground font-mono">{format(time, "HH:mm:ss · MMM d, yyyy")}</p>
            </div>
            <Button variant="ghost" size="icon" onClick={() => logout()} className="text-red-500 hover:bg-muted hover:text-red-600">
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </header>

        <main className="flex-1 overflow-hidden p-6 flex flex-col min-h-0">
          <Tabs defaultValue="products" className="h-full flex flex-col">
            <TabsList className="bg-card border border-border w-full justify-start rounded-lg h-12 mb-4 shrink-0 p-1">
              <TabsTrigger value="products" className="data-[state=active]:bg-primary data-[state=active]:text-white flex-1 max-w-[200px]">
                <Package className="w-4 h-4 mr-2" /> Accessories
              </TabsTrigger>
              <TabsTrigger value="services" className="data-[state=active]:bg-primary data-[state=active]:text-white flex-1 max-w-[200px]">
                <MonitorSmartphone className="w-4 h-4 mr-2" /> Cyber Services
              </TabsTrigger>
            </TabsList>

            <div className="flex-1 overflow-y-auto min-h-0 pr-2 pb-8">
              <TabsContent value="products" className="h-full mt-0 border-none outline-none">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                  {products?.map(p => {
                    const outOfStock = p.quantity <= 0;
                    return (
                      <button
                        key={p.id}
                        disabled={outOfStock}
                        onClick={() => addToCart(p, 'product')}
                        className={`text-left p-4 rounded-xl border flex flex-col h-[140px] transition-all
                          ${outOfStock 
                            ? 'bg-muted/50 border-border/50 opacity-50 cursor-not-allowed' 
                            : 'bg-card border-border hover:border-primary hover:bg-card/80 active:scale-[0.98]'
                          }`}
                      >
                        <Package className="w-6 h-6 text-muted-foreground mb-2" />
                        <h3 className="font-semibold text-sm line-clamp-2 leading-tight flex-1">{p.name}</h3>
                        <div className="w-full flex items-end justify-between mt-2">
                          <span className="font-mono font-bold text-primary">KSh {p.sellingPrice}</span>
                          <span className={`text-xs font-mono ${p.quantity <= 3 ? 'text-primary' : 'text-muted-foreground'}`}>
                            {p.quantity} left
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </TabsContent>

              <TabsContent value="services" className="h-full mt-0 border-none outline-none">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {services?.map(s => (
                    <button
                      key={s.id}
                      onClick={() => addToCart(s, 'service')}
                      className="text-left p-4 rounded-xl bg-card border border-border hover:border-primary hover:bg-card/80 active:scale-[0.98] flex flex-col h-[140px] transition-all"
                    >
                      <MonitorSmartphone className="w-6 h-6 text-muted-foreground mb-2" />
                      <h3 className="font-semibold text-sm line-clamp-2 leading-tight flex-1">{s.name}</h3>
                      <div className="w-full mt-2">
                        <span className="font-mono font-bold text-primary">KSh {s.pricePerUnit}</span>
                        <span className="text-xs text-muted-foreground ml-1">/{s.unit}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </main>
      </div>

      {/* RIGHT PANEL - CART */}
      <div className="w-80 border-l border-border bg-card flex flex-col shrink-0">
        <div className="h-16 border-b border-border flex items-center px-4 justify-between shrink-0">
          <div className="flex items-center gap-2 font-semibold">
            <ShoppingCart className="w-5 h-5 text-primary" />
            Current Sale
          </div>
          <Badge variant="secondary" className="bg-primary/10 text-primary font-mono">{cart.length}</Badge>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50">
              <ShoppingCart className="w-12 h-12 mb-4" />
              <p>Cart is empty</p>
            </div>
          ) : (
            cart.map((item, idx) => (
              <div key={`${item.itemType}-${item.itemId}-${idx}`} className="flex flex-col gap-2 p-3 border border-border rounded-lg bg-background">
                <div className="flex justify-between items-start">
                  <span className="font-medium text-sm leading-tight flex-1 pr-2">{item.itemName}</span>
                  <button onClick={() => removeItem(idx)} className="text-muted-foreground hover:text-red-500 shrink-0">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                
                <div className="flex items-center justify-between mt-1">
                  <div className="flex items-center gap-1 border border-border rounded-md bg-card">
                    <button 
                      onClick={() => updateQuantity(idx, -1)}
                      className="p-1 hover:bg-muted text-muted-foreground hover:text-foreground rounded-l-md"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-8 text-center font-mono text-sm">{item.quantity}</span>
                    <button 
                      onClick={() => updateQuantity(idx, 1)}
                      disabled={item.maxQuantity !== undefined && item.quantity >= item.maxQuantity}
                      className="p-1 hover:bg-muted text-muted-foreground hover:text-foreground rounded-r-md disabled:opacity-50"
                    >
                      <PlusIcon className="w-3 h-3" />
                    </button>
                  </div>
                  <span className="font-mono font-bold text-primary">KSh {item.subtotal}</span>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-4 border-t border-border bg-background shrink-0">
          <div className="flex justify-between items-end mb-4">
            <span className="text-muted-foreground font-medium">TOTAL</span>
            <span className="text-3xl font-bold font-mono text-primary leading-none">KSh {total.toLocaleString()}</span>
          </div>

          <div className="space-y-2">
            <Button 
              disabled={cart.length === 0} 
              onClick={() => setIsMpesaModalOpen(true)}
              className="w-full h-12 text-lg bg-[#065f46] hover:bg-[#065f46]/90 text-white font-semibold"
            >
              Pay via M-Pesa
            </Button>
            <Button 
              disabled={cart.length === 0} 
              onClick={() => setIsCashModalOpen(true)}
              variant="outline" 
              className="w-full h-12 text-lg border-primary text-primary hover:bg-primary/10 font-semibold"
            >
              Cash Payment
            </Button>
            <Button 
              disabled={cart.length === 0} 
              onClick={clearCart}
              variant="ghost" 
              className="w-full text-muted-foreground hover:text-red-500"
            >
              Clear Sale
            </Button>
          </div>
        </div>
      </div>

      {/* CASH MODAL */}
      <Dialog open={isCashModalOpen} onOpenChange={setIsCashModalOpen}>
        <DialogContent className="bg-card border-border sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="text-2xl">Cash Payment</DialogTitle>
          </DialogHeader>
          <div className="py-6 space-y-6">
            <div className="text-center">
              <p className="text-muted-foreground mb-1">Amount Due</p>
              <p className="text-4xl font-bold font-mono text-primary">KSh {total.toLocaleString()}</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="tendered">Amount Tendered (KSh)</Label>
              <Input 
                id="tendered" 
                type="number" 
                value={tenderedAmount} 
                onChange={e => setTenderedAmount(e.target.value)}
                className="bg-background border-border font-mono text-xl h-14 text-center" 
                autoFocus
              />
            </div>

            <div className={`p-4 rounded-lg border text-center ${tendered >= total ? 'bg-green-500/10 border-green-500/20' : 'bg-primary/10 border-primary/20'}`}>
              <p className="text-sm font-medium mb-1">
                {tendered >= total ? "Change to return:" : "Still needed:"}
              </p>
              <p className={`text-2xl font-bold font-mono ${tendered >= total ? 'text-green-500' : 'text-primary'}`}>
                KSh {Math.abs(change).toLocaleString()}
              </p>
            </div>

            <Button 
              onClick={() => finalizeTransaction('cash')}
              disabled={tendered < total || createTransaction.isPending}
              className="w-full h-14 text-lg bg-primary hover:bg-accent text-white"
            >
              {createTransaction.isPending ? <Loader2 className="w-6 h-6 animate-spin" /> : "Confirm Sale"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* MPESA MODAL */}
      <Dialog open={isMpesaModalOpen} onOpenChange={(open) => {
        if (!open && mpesaStage === 3) {
          if(!confirm("Are you sure you want to cancel the M-Pesa request?")) return;
        }
        setIsMpesaModalOpen(open);
        if (!open) {
          setTimeout(() => { setMpesaStage(1); setMpesaResult(null); setMpesaRef(""); setTenderedAmount(""); }, 500);
        }
      }}>
        <DialogContent className="bg-card border-border sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="text-2xl text-center">M-Pesa Payment</DialogTitle>
          </DialogHeader>
          <div className="py-6 min-h-[300px] flex flex-col items-center justify-center">
            
            {mpesaStage === 1 && (
              <div className="w-full space-y-6">
                <div className="text-center">
                  <p className="text-muted-foreground mb-1">Amount Due</p>
                  <p className="text-4xl font-bold font-mono text-primary">KSh {total.toLocaleString()}</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Customer Phone Number</Label>
                  <Input 
                    id="phone" 
                    value={mpesaPhone} 
                    onChange={e => setMpesaPhone(e.target.value)}
                    className="bg-background border-border font-mono text-xl h-14 text-center tracking-widest" 
                    placeholder="07..."
                  />
                </div>
                <Button 
                  onClick={startMpesa}
                  className="w-full h-14 text-lg bg-[#065f46] hover:bg-[#065f46]/90 text-white"
                >
                  Send Prompt
                </Button>
              </div>
            )}

            {mpesaStage === 2 && (
              <div className="text-center space-y-4">
                <Loader2 className="w-12 h-12 animate-spin text-[#065f46] mx-auto" />
                <p className="text-lg font-medium">Connecting to Safaricom...</p>
              </div>
            )}

            {mpesaStage === 3 && (
              <div className="text-center space-y-6 w-full">
                <div className="relative w-24 h-24 mx-auto">
                  <div className="absolute inset-0 border-4 border-primary/20 rounded-full"></div>
                  <div className="absolute inset-0 border-4 border-primary rounded-full border-t-transparent animate-spin"></div>
                  <div className="absolute inset-0 flex items-center justify-center font-mono font-bold text-xl">
                    {countdown}s
                  </div>
                </div>
                <div>
                  <p className="text-xl font-semibold mb-2">Waiting for customer...</p>
                  <p className="text-muted-foreground font-mono">{mpesaPhone}</p>
                </div>
                <p className="text-primary font-bold animate-pulse uppercase tracking-widest text-sm">
                  Do not close this window
                </p>
              </div>
            )}

            {mpesaStage === 4 && (
              <div className="text-center space-y-6 w-full">
                {mpesaResult === 'success' ? (
                  <>
                    <CheckCircle2 className="w-20 h-20 text-green-500 mx-auto" />
                    <div>
                      <h3 className="text-2xl font-bold text-green-500 mb-2">Payment Received!</h3>
                      <div className="bg-background border border-border p-4 rounded-lg mt-4">
                        <p className="text-sm text-muted-foreground mb-1">M-Pesa Receipt Number</p>
                        <p className="font-mono text-xl font-bold tracking-widest">{mpesaRef}</p>
                      </div>
                    </div>
                    <Button 
                      onClick={() => finalizeTransaction('mpesa')}
                      disabled={createTransaction.isPending}
                      className="w-full h-14 text-lg bg-green-600 hover:bg-green-700 text-white"
                    >
                      {createTransaction.isPending ? <Loader2 className="w-6 h-6 animate-spin" /> : "Complete Sale"}
                    </Button>
                  </>
                ) : (
                  <>
                    <XCircle className="w-20 h-20 text-primary mx-auto" />
                    <div>
                      <h3 className="text-2xl font-bold text-primary mb-2">Payment Failed</h3>
                      <p className="text-muted-foreground">Customer cancelled or timeout reached.</p>
                    </div>
                    <div className="flex gap-4">
                      <Button variant="outline" className="flex-1 h-12 border-border" onClick={() => setIsMpesaModalOpen(false)}>
                        Cancel
                      </Button>
                      <Button className="flex-1 h-12 bg-primary text-white" onClick={() => setMpesaStage(1)}>
                        Try Again
                      </Button>
                    </div>
                  </>
                )}
              </div>
            )}

          </div>
        </DialogContent>
      </Dialog>

      {/* PRINT RECEIPT MODAL */}
      <Dialog open={isReceiptModalOpen} onOpenChange={setIsReceiptModalOpen}>
        <DialogContent className="bg-white text-black sm:max-w-[350px] print:w-full print:max-w-none print:shadow-none print:border-none print:m-0 print:p-0 border-border">
          <div className="print-area p-4 font-mono text-sm">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold font-sans tracking-widest mb-1">MAMICAR</h2>
              <p className="text-xs uppercase">Cyber & Accessories</p>
              <p className="text-xs mt-2 border-b border-dashed border-gray-300 pb-2">
                {format(new Date(), "dd/MM/yyyy HH:mm:ss")}
              </p>
            </div>

            <div className="space-y-2 mb-4 border-b border-dashed border-gray-300 pb-4">
              <div className="flex justify-between">
                <span>Receipt:</span>
                <span className="font-bold">{lastTxId}</span>
              </div>
              <div className="flex justify-between">
                <span>Cashier:</span>
                <span>{user.name}</span>
              </div>
            </div>

            <div className="space-y-3 mb-4 border-b border-dashed border-gray-300 pb-4">
              <div className="flex justify-between font-bold mb-1">
                <span>Item</span>
                <span>Total</span>
              </div>
              {cart.map((item, i) => (
                <div key={i} className="flex justify-between">
                  <span className="truncate pr-2">{item.quantity}x {item.itemName}</span>
                  <span>{item.subtotal}</span>
                </div>
              ))}
            </div>

            <div className="space-y-1 mb-6 text-base">
              <div className="flex justify-between font-bold text-lg border-y border-dashed border-gray-300 py-2 my-2">
                <span>TOTAL KSh</span>
                <span>{total.toLocaleString()}</span>
              </div>
            </div>

            <div className="text-center text-xs space-y-1">
              <p>Thank you for your business!</p>
              <p>Welcome again.</p>
            </div>
          </div>
          
          <div className="mt-6 flex justify-end gap-2 print:hidden p-4 bg-gray-50 border-t border-gray-200">
            <Button variant="outline" onClick={() => setIsReceiptModalOpen(false)}>Close</Button>
            <Button onClick={printReceipt} className="bg-black hover:bg-gray-800 text-white">
              <Printer className="w-4 h-4 mr-2" /> Print Receipt
            </Button>
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
}
