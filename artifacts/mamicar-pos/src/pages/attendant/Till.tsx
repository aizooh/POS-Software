import { useState, useEffect, useRef } from "react";
import {
  useListProducts,
  useListServices,
  useCreateTransaction,
  useInitiateMpesa,
  useGetMpesaStatus,
  getListProductsQueryKey,
} from "@workspace/api-client-react";
import type { Product, Service } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { useQueryClient } from "@tanstack/react-query";

interface CartItem {
  id: string;
  type: "product" | "service";
  itemId: number;
  name: string;
  qty: number;
  unitPrice: number;
  buyingPrice: number | null;
}

function formatKsh(n: number) {
  return `KSh ${n.toLocaleString("en-KE", { minimumFractionDigits: 0 })}`;
}

function MpesaModal({
  total,
  onPay,
  onCancel,
}: {
  total: number;
  onPay: (phone: string) => void;
  onCancel: () => void;
}) {
  const [phone, setPhone] = useState("");
  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="bg-card border border-card-border rounded-lg w-full max-w-sm">
        <div className="px-5 py-4 border-b border-card-border">
          <h3 className="text-sm font-semibold text-foreground">M-Pesa Payment</h3>
          <p className="text-xs font-mono text-muted-foreground mt-0.5">Total: {formatKsh(total)}</p>
        </div>
        <div className="px-5 py-4 space-y-4">
          <div>
            <label className="block text-xs font-mono text-muted-foreground mb-1">Customer Phone</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="07XXXXXXXX"
              className="w-full bg-muted border border-border rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary font-mono"
            />
          </div>
          <div className="flex gap-3">
            <button onClick={onCancel} className="flex-1 py-2 rounded-md border border-border text-sm text-muted-foreground hover:text-foreground transition-colors">Cancel</button>
            <button
              onClick={() => phone && onPay(phone)}
              disabled={!phone}
              className="flex-1 py-2 rounded-md bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 disabled:opacity-40 transition-opacity"
            >
              Send STK Push
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function MpesaWaiting({
  checkoutRequestId,
  onComplete,
  onFail,
}: {
  checkoutRequestId: string;
  onComplete: () => void;
  onFail: () => void;
}) {
  const pollCount = useRef(0);
  const { data: status } = useGetMpesaStatus(
    { checkoutRequestId },
    { query: { refetchInterval: 2000, enabled: true } }
  );

  useEffect(() => {
    if (!status) return;
    if (status.status === "completed") {
      onComplete();
    } else if (status.status === "failed") {
      onFail();
    }
  }, [status, onComplete, onFail]);

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="bg-card border border-card-border rounded-lg w-full max-w-sm px-5 py-8 text-center">
        <div className="w-10 h-10 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto mb-4" />
        <p className="text-foreground font-semibold mb-1">Awaiting M-Pesa Payment</p>
        <p className="text-muted-foreground text-sm font-mono">Customer should approve on their phone...</p>
        <button onClick={onFail} className="mt-6 text-xs font-mono text-muted-foreground hover:text-foreground transition-colors">Cancel</button>
      </div>
    </div>
  );
}

function ReceiptModal({ items, total, method, ref: reference, onClose }: {
  items: CartItem[];
  total: number;
  method: "cash" | "mpesa";
  ref: string;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="bg-card border border-card-border rounded-lg w-full max-w-sm">
        <div className="px-5 py-4 border-b border-card-border text-center">
          <h3 className="text-sm font-semibold text-foreground">Payment Complete</h3>
          <p className="text-xs font-mono text-muted-foreground mt-0.5">{reference}</p>
        </div>
        <div className="px-5 py-4 space-y-2">
          {items.map((item) => (
            <div key={item.id} className="flex justify-between text-xs font-mono text-muted-foreground">
              <span>{item.name} x{item.qty}</span>
              <span>{formatKsh(item.unitPrice * item.qty)}</span>
            </div>
          ))}
          <div className="border-t border-border pt-2 flex justify-between text-sm font-semibold text-foreground">
            <span>Total</span>
            <span>{formatKsh(total)}</span>
          </div>
          <div className="flex justify-between text-xs font-mono text-muted-foreground">
            <span>Method</span>
            <span className="uppercase">{method}</span>
          </div>
        </div>
        <div className="px-5 pb-4">
          <button onClick={onClose} className="w-full py-2.5 rounded-md bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity">
            New Sale
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Till() {
  const { user, logout } = useAuth();
  const qc = useQueryClient();
  const { data: products = [] } = useListProducts();
  const { data: services = [] } = useListServices();
  const createTransaction = useCreateTransaction();
  const initiateMpesa = useInitiateMpesa();

  const [cart, setCart] = useState<CartItem[]>([]);
  const [catalogTab, setCatalogTab] = useState<"products" | "services">("products");
  const [checkoutModal, setCheckoutModal] = useState(false);
  const [mpesaPhone, setMpesaPhone] = useState(false);
  const [mpesaCheckoutId, setMpesaCheckoutId] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{ items: CartItem[]; total: number; method: "cash" | "mpesa"; ref: string } | null>(null);
  const [svcQty, setSvcQty] = useState<Record<number, number>>({});

  const total = cart.reduce((s, i) => s + i.unitPrice * i.qty, 0);
  const profit = cart.reduce((s, i) => {
    const cost = i.buyingPrice != null ? i.buyingPrice * i.qty : 0;
    return s + (i.unitPrice * i.qty - cost);
  }, 0);

  function addProduct(p: Product) {
    setCart((prev) => {
      const ex = prev.find((c) => c.itemId === p.id && c.type === "product");
      if (ex) return prev.map((c) => c.itemId === p.id && c.type === "product" ? { ...c, qty: c.qty + 1 } : c);
      return [...prev, { id: `product-${p.id}`, type: "product", itemId: p.id, name: p.name, qty: 1, unitPrice: p.sellingPrice, buyingPrice: p.buyingPrice }];
    });
  }

  function addService(s: Service, qty: number) {
    if (qty <= 0) return;
    setCart((prev) => {
      const id = `service-${s.id}`;
      const ex = prev.find((c) => c.id === id);
      if (ex) return prev.map((c) => c.id === id ? { ...c, qty: c.qty + qty } : c);
      return [...prev, { id, type: "service", itemId: s.id, name: s.name, qty, unitPrice: s.pricePerUnit, buyingPrice: null }];
    });
    setSvcQty((prev) => ({ ...prev, [s.id]: 1 }));
  }

  function updateQty(id: string, delta: number) {
    setCart((prev) =>
      prev.map((c) => c.id === id ? { ...c, qty: Math.max(1, c.qty + delta) } : c)
    );
  }

  function removeItem(id: string) {
    setCart((prev) => prev.filter((c) => c.id !== id));
  }

  async function handleCash() {
    if (!user) return;
    const resp = await createTransaction.mutateAsync({
      data: {
        attendantId: user.id,
        paymentMethod: "cash",
        subtotal: total,
        total,
        profit,
        items: cart.map((c) => ({
          itemType: c.type,
          itemId: c.itemId,
          itemName: c.name,
          quantity: c.qty,
          unitPrice: c.unitPrice,
          buyingPrice: c.buyingPrice,
          subtotal: c.unitPrice * c.qty,
        })),
      },
    });
    qc.invalidateQueries({ queryKey: getListProductsQueryKey() });
    const savedCart = [...cart];
    setReceipt({ items: savedCart, total, method: "cash", ref: resp.reference });
    setCart([]);
    setCheckoutModal(false);
  }

  async function handleMpesaPay(phone: string) {
    if (!user) return;
    setMpesaPhone(false);
    const resp = await initiateMpesa.mutateAsync({
      data: {
        phone,
        amount: total,
        attendantId: user.id,
        subtotal: total,
        profit,
        transactionItems: cart.map((c) => ({
          itemType: c.type,
          itemId: c.itemId,
          itemName: c.name,
          quantity: c.qty,
          unitPrice: c.unitPrice,
          buyingPrice: c.buyingPrice,
          subtotal: c.unitPrice * c.qty,
        })),
      },
    });
    setMpesaCheckoutId(resp.checkoutRequestId);
    setCheckoutModal(false);
  }

  function handleMpesaComplete() {
    qc.invalidateQueries({ queryKey: getListProductsQueryKey() });
    const savedCart = [...cart];
    setReceipt({ items: savedCart, total, method: "mpesa", ref: `MPE-${Date.now()}` });
    setCart([]);
    setMpesaCheckoutId(null);
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="h-12 border-b border-border flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-sm font-bold text-foreground">Mamicar POS</span>
          <span className="text-xs font-mono text-muted-foreground">{user?.name}</span>
        </div>
        <button onClick={logout} className="text-xs font-mono text-muted-foreground hover:text-foreground transition-colors">Sign Out</button>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 flex flex-col min-w-0 border-r border-border">
          <div className="flex gap-1 p-2 border-b border-border bg-background shrink-0">
            {(["products", "services"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setCatalogTab(t)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors ${catalogTab === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                {t === "products" ? "Accessories" : "Services"}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3">
            {catalogTab === "products" ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                {products.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => addProduct(p)}
                    disabled={p.quantity <= 0}
                    className="bg-card border border-card-border rounded-lg p-3 text-left hover:border-primary disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    <p className="text-xs font-medium text-foreground truncate mb-1">{p.name}</p>
                    <p className="text-[10px] font-mono text-muted-foreground mb-2">{p.category}</p>
                    <p className="text-sm font-bold text-primary">{formatKsh(p.sellingPrice)}</p>
                    <p className="text-[10px] font-mono text-muted-foreground mt-1">Stock: {p.quantity}</p>
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {services.map((s) => (
                  <div key={s.id} className="bg-card border border-card-border rounded-lg p-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">{s.name}</p>
                      <p className="text-[10px] font-mono text-muted-foreground">{formatKsh(s.pricePerUnit)}/{s.unit}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <input
                        type="number"
                        min="1"
                        value={svcQty[s.id] ?? 1}
                        onChange={(e) => setSvcQty((prev) => ({ ...prev, [s.id]: Number(e.target.value) }))}
                        className="w-14 bg-muted border border-border rounded px-2 py-1 text-xs font-mono text-foreground text-center focus:outline-none focus:border-primary"
                      />
                      <button
                        onClick={() => addService(s, svcQty[s.id] ?? 1)}
                        className="px-3 py-1 bg-primary text-primary-foreground text-xs font-semibold rounded hover:opacity-90 transition-opacity"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="w-72 shrink-0 flex flex-col bg-background">
          <div className="px-4 py-3 border-b border-border shrink-0">
            <h3 className="text-sm font-semibold text-foreground">Cart</h3>
          </div>

          <div className="flex-1 overflow-y-auto">
            {cart.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <p className="text-muted-foreground text-xs font-mono">Empty — add items</p>
              </div>
            ) : (
              <div className="p-3 space-y-2">
                {cart.map((item) => (
                  <div key={item.id} className="bg-card border border-card-border rounded-lg px-3 py-2">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-foreground truncate flex-1 mr-2">{item.name}</span>
                      <button onClick={() => removeItem(item.id)} className="text-muted-foreground hover:text-red-500 text-xs transition-colors shrink-0">x</button>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <button onClick={() => updateQty(item.id, -1)} className="w-5 h-5 rounded bg-muted text-foreground text-xs flex items-center justify-center hover:bg-primary hover:text-primary-foreground transition-colors">-</button>
                        <span className="text-xs font-mono text-foreground w-4 text-center">{item.qty}</span>
                        <button onClick={() => updateQty(item.id, 1)} className="w-5 h-5 rounded bg-muted text-foreground text-xs flex items-center justify-center hover:bg-primary hover:text-primary-foreground transition-colors">+</button>
                      </div>
                      <span className="text-xs font-mono text-foreground">{formatKsh(item.unitPrice * item.qty)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-4 border-t border-border shrink-0 space-y-3">
            <div className="flex justify-between text-sm font-bold text-foreground">
              <span>Total</span>
              <span>{formatKsh(total)}</span>
            </div>
            <button
              onClick={() => setCheckoutModal(true)}
              disabled={cart.length === 0}
              className="w-full py-3 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 disabled:opacity-40 transition-opacity"
            >
              Checkout
            </button>
          </div>
        </div>
      </div>

      {checkoutModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-card-border rounded-lg w-full max-w-sm">
            <div className="px-5 py-4 border-b border-card-border">
              <h3 className="text-sm font-semibold text-foreground">Checkout</h3>
              <p className="text-lg font-bold text-primary mt-1">{formatKsh(total)}</p>
            </div>
            <div className="px-5 py-4 space-y-3">
              <button
                onClick={handleCash}
                disabled={createTransaction.isPending}
                className="w-full py-3 rounded-lg bg-card border-2 border-border hover:border-primary text-foreground font-semibold text-sm transition-colors disabled:opacity-50"
              >
                {createTransaction.isPending ? "Processing..." : "Cash"}
              </button>
              <button
                onClick={() => { setMpesaPhone(true); setCheckoutModal(false); }}
                className="w-full py-3 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity"
              >
                M-Pesa
              </button>
              <button onClick={() => setCheckoutModal(false)} className="w-full py-2 text-xs font-mono text-muted-foreground hover:text-foreground transition-colors">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {mpesaPhone && !mpesaCheckoutId && (
        <MpesaModal
          total={total}
          onPay={handleMpesaPay}
          onCancel={() => setMpesaPhone(false)}
        />
      )}

      {mpesaCheckoutId && (
        <MpesaWaiting
          checkoutRequestId={mpesaCheckoutId}
          onComplete={handleMpesaComplete}
          onFail={() => { setMpesaCheckoutId(null); alert("M-Pesa payment failed. Please try again."); }}
        />
      )}

      {receipt && (
        <ReceiptModal
          items={receipt.items}
          total={receipt.total}
          method={receipt.method}
          ref={receipt.ref}
          onClose={() => setReceipt(null)}
        />
      )}
    </div>
  );
}
