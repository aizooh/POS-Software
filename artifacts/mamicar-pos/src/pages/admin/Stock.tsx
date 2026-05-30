import { useState } from "react";
import { useLocation } from "wouter";
import Sidebar from "@/components/Sidebar";
import {
  useListProducts,
  useCreateProduct,
  useUpdateProduct,
  useListServices,
  useCreateService,
  useUpdateService,
  getListProductsQueryKey,
  getListServicesQueryKey,
} from "@workspace/api-client-react";
import type { Product, Service } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

function getInitialTab(search: string): "products" | "services" {
  const params = new URLSearchParams(search);
  return params.get("tab") === "services" ? "services" : "products";
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-card border border-card-border rounded-lg w-full max-w-md">
        <div className="px-5 py-4 border-b border-card-border flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-lg leading-none">x</button>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

function ProductForm({ initial, onSave, onCancel }: {
  initial?: Partial<Product>;
  onSave: (data: { name: string; category: string; buyingPrice: number; sellingPrice: number; quantity: number; lowStockThreshold: number }) => Promise<void>;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [category, setCategory] = useState(initial?.category ?? "");
  const [buyingPrice, setBuyingPrice] = useState(String(initial?.buyingPrice ?? ""));
  const [sellingPrice, setSellingPrice] = useState(String(initial?.sellingPrice ?? ""));
  const [quantity, setQuantity] = useState(String(initial?.quantity ?? "0"));
  const [lowStock, setLowStock] = useState(String(initial?.lowStockThreshold ?? "5"));
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        name,
        category,
        buyingPrice: Number(buyingPrice),
        sellingPrice: Number(sellingPrice),
        quantity: Number(quantity),
        lowStockThreshold: Number(lowStock),
      });
    } finally {
      setSaving(false);
    }
  }

  const inputClass = "w-full bg-muted border border-border rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary placeholder:text-muted-foreground";
  const labelClass = "block text-xs font-mono text-muted-foreground mb-1";

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label className={labelClass}>Name</label>
        <input required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="Product name" />
      </div>
      <div>
        <label className={labelClass}>Category</label>
        <input required value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass} placeholder="e.g. Cables, Flash Drives" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>Buying Price (KSh)</label>
          <input required type="number" min="0" step="0.01" value={buyingPrice} onChange={(e) => setBuyingPrice(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Selling Price (KSh)</label>
          <input required type="number" min="0" step="0.01" value={sellingPrice} onChange={(e) => setSellingPrice(e.target.value)} className={inputClass} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>Quantity</label>
          <input required type="number" min="0" value={quantity} onChange={(e) => setQuantity(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Low Stock Alert</label>
          <input required type="number" min="0" value={lowStock} onChange={(e) => setLowStock(e.target.value)} className={inputClass} />
        </div>
      </div>
      <div className="flex gap-3 pt-2">
        <button type="button" onClick={onCancel} className="flex-1 py-2 rounded-md border border-border text-sm text-muted-foreground hover:text-foreground transition-colors">Cancel</button>
        <button type="submit" disabled={saving} className="flex-1 py-2 rounded-md bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity">
          {saving ? "Saving..." : "Save"}
        </button>
      </div>
    </form>
  );
}

function ServiceForm({ initial, onSave, onCancel }: {
  initial?: Partial<Service>;
  onSave: (data: { name: string; category: string; pricePerUnit: number; unit: string; icon?: string }) => Promise<void>;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [category, setCategory] = useState(initial?.category ?? "");
  const [pricePerUnit, setPricePerUnit] = useState(String(initial?.pricePerUnit ?? ""));
  const [unit, setUnit] = useState(initial?.unit ?? "");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({ name, category, pricePerUnit: Number(pricePerUnit), unit });
    } finally {
      setSaving(false);
    }
  }

  const inputClass = "w-full bg-muted border border-border rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary placeholder:text-muted-foreground";
  const labelClass = "block text-xs font-mono text-muted-foreground mb-1";

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label className={labelClass}>Service Name</label>
        <input required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="e.g. Printing, Scanning" />
      </div>
      <div>
        <label className={labelClass}>Category</label>
        <input required value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass} placeholder="e.g. Cyber, Photo" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>Price per Unit (KSh)</label>
          <input required type="number" min="0" step="0.01" value={pricePerUnit} onChange={(e) => setPricePerUnit(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Unit</label>
          <input required value={unit} onChange={(e) => setUnit(e.target.value)} className={inputClass} placeholder="e.g. page, hour" />
        </div>
      </div>
      <div className="flex gap-3 pt-2">
        <button type="button" onClick={onCancel} className="flex-1 py-2 rounded-md border border-border text-sm text-muted-foreground hover:text-foreground transition-colors">Cancel</button>
        <button type="submit" disabled={saving} className="flex-1 py-2 rounded-md bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity">
          {saving ? "Saving..." : "Save"}
        </button>
      </div>
    </form>
  );
}

export default function Stock() {
  const [location] = useLocation();
  const search = typeof window !== "undefined" ? window.location.search : "";
  const [tab, setTab] = useState<"products" | "services">(getInitialTab(search));
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [showAddService, setShowAddService] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [editService, setEditService] = useState<Service | null>(null);
  const qc = useQueryClient();

  const { data: products = [], isLoading: prodLoading } = useListProducts();
  const { data: services = [], isLoading: svcLoading } = useListServices();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const createService = useCreateService();
  const updateService = useUpdateService();

  async function handleCreateProduct(data: { name: string; category: string; buyingPrice: number; sellingPrice: number; quantity: number; lowStockThreshold: number }) {
    await createProduct.mutateAsync({ data });
    qc.invalidateQueries({ queryKey: getListProductsQueryKey() });
    setShowAddProduct(false);
  }

  async function handleUpdateProduct(id: number, data: Partial<Product>) {
    await updateProduct.mutateAsync({ id, data });
    qc.invalidateQueries({ queryKey: getListProductsQueryKey() });
    setEditProduct(null);
  }

  async function handleCreateService(data: { name: string; category: string; pricePerUnit: number; unit: string; icon?: string }) {
    await createService.mutateAsync({ data });
    qc.invalidateQueries({ queryKey: getListServicesQueryKey() });
    setShowAddService(false);
  }

  async function handleUpdateService(id: number, data: Partial<Service>) {
    await updateService.mutateAsync({ id, data });
    qc.invalidateQueries({ queryKey: getListServicesQueryKey() });
    setEditService(null);
  }

  const fmt = (n: number) => `KSh ${n.toLocaleString("en-KE")}`;

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 p-6 overflow-auto">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-foreground">Catalog</h2>
          <button
            onClick={() => tab === "products" ? setShowAddProduct(true) : setShowAddService(true)}
            className="px-4 py-2 bg-primary text-primary-foreground text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity"
          >
            + Add {tab === "products" ? "Product" : "Service"}
          </button>
        </div>

        <div className="flex gap-1 p-1 bg-muted rounded-lg mb-6 w-fit">
          {(["products", "services"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-1.5 rounded-md text-sm font-medium capitalize transition-colors ${tab === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              {t === "products" ? "Accessories" : "Services"}
            </button>
          ))}
        </div>

        {tab === "products" && (
          <div className="bg-card border border-card-border rounded-lg overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  {["Name", "Category", "Buying", "Selling", "Stock", "Status", ""].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-[11px] font-mono uppercase tracking-widest text-muted-foreground">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {prodLoading ? (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground text-sm font-mono">Loading...</td></tr>
                ) : products.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground text-sm font-mono">No products yet</td></tr>
                ) : products.map((p) => (
                  <tr key={p.id} className="border-b border-border/50 hover:bg-muted/20">
                    <td className="px-4 py-3 font-medium text-foreground">{p.name}</td>
                    <td className="px-4 py-3 text-muted-foreground text-xs font-mono">{p.category}</td>
                    <td className="px-4 py-3 font-mono text-xs">{fmt(p.buyingPrice)}</td>
                    <td className="px-4 py-3 font-mono text-xs">{fmt(p.sellingPrice)}</td>
                    <td className="px-4 py-3">
                      <span className={`font-mono text-xs px-2 py-0.5 rounded ${p.quantity <= p.lowStockThreshold ? "bg-red-900/40 text-red-400" : "bg-muted text-muted-foreground"}`}>
                        {p.quantity}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-mono ${p.isActive ? "text-green-500" : "text-muted-foreground"}`}>
                        {p.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => setEditProduct(p)} className="text-xs text-muted-foreground hover:text-primary transition-colors font-mono">Edit</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "services" && (
          <div className="bg-card border border-card-border rounded-lg overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  {["Name", "Category", "Price/Unit", "Unit", ""].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-[11px] font-mono uppercase tracking-widest text-muted-foreground">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {svcLoading ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground text-sm font-mono">Loading...</td></tr>
                ) : services.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground text-sm font-mono">No services yet</td></tr>
                ) : services.map((s) => (
                  <tr key={s.id} className="border-b border-border/50 hover:bg-muted/20">
                    <td className="px-4 py-3 font-medium text-foreground">{s.name}</td>
                    <td className="px-4 py-3 text-muted-foreground text-xs font-mono">{s.category}</td>
                    <td className="px-4 py-3 font-mono text-xs">{fmt(s.pricePerUnit)}</td>
                    <td className="px-4 py-3 text-muted-foreground text-xs font-mono">/{s.unit}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => setEditService(s)} className="text-xs text-muted-foreground hover:text-primary transition-colors font-mono">Edit</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {showAddProduct && (
        <Modal title="Add Accessory" onClose={() => setShowAddProduct(false)}>
          <ProductForm onSave={handleCreateProduct} onCancel={() => setShowAddProduct(false)} />
        </Modal>
      )}
      {editProduct && (
        <Modal title="Edit Accessory" onClose={() => setEditProduct(null)}>
          <ProductForm
            initial={editProduct}
            onSave={(data) => handleUpdateProduct(editProduct.id, data)}
            onCancel={() => setEditProduct(null)}
          />
        </Modal>
      )}
      {showAddService && (
        <Modal title="Add Service" onClose={() => setShowAddService(false)}>
          <ServiceForm onSave={handleCreateService} onCancel={() => setShowAddService(false)} />
        </Modal>
      )}
      {editService && (
        <Modal title="Edit Service" onClose={() => setEditService(null)}>
          <ServiceForm
            initial={editService}
            onSave={(data) => handleUpdateService(editService.id, data)}
            onCancel={() => setEditService(null)}
          />
        </Modal>
      )}
    </div>
  );
}
