import { useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import {
  useListProducts, useCreateProduct, useUpdateProduct, useDeleteProduct,
  useListServices, useCreateService, useUpdateService, useDeleteService,
  getListProductsQueryKey, getListServicesQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Edit2, Trash2, Loader2, Package, Monitor } from "lucide-react";
import type { Product, Service } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

type Tab = "products" | "services";

// ─── UNITS for cyber services ────────────────────────────────────────────────
const UNIT_OPTIONS = ["hour", "page", "session", "print", "job", "scan", "copy"];

function getInitialTab(): Tab {
  if (typeof window !== "undefined") {
    const p = new URLSearchParams(window.location.search).get("tab");
    if (p === "services") return "services";
  }
  return "products";
}

export default function Stock() {
  const [tab, setTab] = useState<Tab>(getInitialTab);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Catalog</h2>
          <p className="text-muted-foreground mt-1">Manage accessories stock and cyber services.</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-card border border-border rounded-lg p-1 w-fit">
          <button
            onClick={() => setTab("products")}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              tab === "products"
                ? "bg-primary text-white"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            <Package size={16} />
            Accessories
          </button>
          <button
            onClick={() => setTab("services")}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              tab === "services"
                ? "bg-primary text-white"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            <Monitor size={16} />
            Cyber Services
          </button>
        </div>

        {tab === "products" ? <ProductsTab /> : <ServicesTab />}
      </div>
    </AdminLayout>
  );
}

// ─── PRODUCTS TAB ─────────────────────────────────────────────────────────────
function ProductsTab() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const { data: products, isLoading } = useListProducts();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [buyingPrice, setBuyingPrice] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [threshold, setThreshold] = useState("5");

  const openAdd = () => {
    setEditing(null);
    setName(""); setCategory(""); setBuyingPrice(""); setSellingPrice(""); setQuantity(""); setThreshold("5");
    setIsModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setName(p.name); setCategory(p.category);
    setBuyingPrice(p.buyingPrice.toString()); setSellingPrice(p.sellingPrice.toString());
    setQuantity(p.quantity.toString()); setThreshold(p.lowStockThreshold.toString());
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name, category,
      buyingPrice: Number(buyingPrice),
      sellingPrice: Number(sellingPrice),
      quantity: Number(quantity),
      lowStockThreshold: Number(threshold),
    };
    const onSuccess = () => {
      queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
      setIsModalOpen(false);
    };
    if (editing) {
      updateProduct.mutate({ id: editing.id, data: payload }, { onSuccess });
    } else {
      createProduct.mutate({ data: payload }, { onSuccess });
    }
  };

  const handleDelete = (id: number) => {
    if (!confirm("Delete this product?")) return;
    deleteProduct.mutate({ id }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() }),
    });
  };

  const bp = Number(buyingPrice) || 0;
  const sp = Number(sellingPrice) || 0;
  const profit = sp - bp;
  const margin = bp > 0 ? ((profit / bp) * 100).toFixed(1) : 0;

  const filtered = products?.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center bg-card border border-border rounded-md px-3 py-2 w-full max-w-sm">
          <Search className="w-4 h-4 text-muted-foreground mr-2 shrink-0" />
          <input
            type="text" placeholder="Search accessories..."
            value={search} onChange={e => setSearch(e.target.value)}
            className="bg-transparent border-none outline-none text-foreground placeholder:text-muted-foreground w-full text-sm font-mono"
          />
        </div>
        <Button onClick={openAdd} className="bg-primary hover:bg-accent text-white shrink-0">
          <Plus className="w-4 h-4 mr-2" /> Add Item
        </Button>
      </div>

      <div className="bg-card border border-border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead>Name</TableHead>
              <TableHead>Category</TableHead>
              <TableHead className="text-right">BP (KSh)</TableHead>
              <TableHead className="text-right">SP (KSh)</TableHead>
              <TableHead className="text-right">Profit</TableHead>
              <TableHead className="text-center">Stock</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={7} className="h-32 text-center"><Loader2 className="w-6 h-6 animate-spin text-primary mx-auto" /></TableCell></TableRow>
            ) : filtered?.map(p => {
              const pProfit = p.sellingPrice - p.buyingPrice;
              const pMargin = p.buyingPrice > 0 ? ((pProfit / p.buyingPrice) * 100).toFixed(0) : 0;
              const stockColor = p.quantity <= 3
                ? "bg-primary/10 text-primary border-primary/20"
                : p.quantity <= 8
                  ? "bg-orange-500/10 text-orange-500 border-orange-500/20"
                  : "bg-green-500/10 text-green-500 border-green-500/20";
              return (
                <TableRow key={p.id} className="border-border hover:bg-muted/50">
                  <TableCell className="font-medium">{p.name}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">{p.category}</TableCell>
                  <TableCell className="text-right font-mono">{p.buyingPrice}</TableCell>
                  <TableCell className="text-right font-mono text-primary font-bold">{p.sellingPrice}</TableCell>
                  <TableCell className="text-right">
                    <div className="font-mono text-green-500">{pProfit}</div>
                    <div className="text-xs text-muted-foreground">{pMargin}%</div>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant="outline" className={`font-mono ${stockColor}`}>{p.quantity}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(p)} className="hover:text-primary"><Edit2 className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(p.id)} className="text-muted-foreground hover:text-primary"><Trash2 className="w-4 h-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
            {filtered?.length === 0 && (
              <TableRow><TableCell colSpan={7} className="h-32 text-center text-muted-foreground">No accessories found.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="bg-card border-border text-foreground sm:max-w-[500px]">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle className="text-xl">{editing ? "Edit Accessory" : "Add Accessory"}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Item Name</Label>
                  <Input value={name} onChange={e => setName(e.target.value)} className="bg-background border-border" required />
                </div>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Input value={category} onChange={e => setCategory(e.target.value)} placeholder="e.g. Cables, Headsets" className="bg-background border-border" required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Buying Price (KSh)</Label>
                  <Input type="number" value={buyingPrice} onChange={e => setBuyingPrice(e.target.value)} className="bg-background border-border font-mono" required min="0" />
                </div>
                <div className="space-y-2">
                  <Label>Selling Price (KSh)</Label>
                  <Input type="number" value={sellingPrice} onChange={e => setSellingPrice(e.target.value)} className="bg-background border-border font-mono text-primary" required min="0" />
                </div>
              </div>
              {bp > 0 && sp > 0 && (
                <div className="p-3 bg-background border border-border rounded-md text-sm text-center">
                  Profit per unit: <span className="font-mono text-green-500 font-bold">KSh {profit}</span>{" "}
                  <span className="text-muted-foreground">· {margin}% margin</span>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Quantity in Stock</Label>
                  <Input type="number" value={quantity} onChange={e => setQuantity(e.target.value)} className="bg-background border-border font-mono" required min="0" />
                </div>
                <div className="space-y-2">
                  <Label>Low Stock Alert At</Label>
                  <Input type="number" value={threshold} onChange={e => setThreshold(e.target.value)} className="bg-background border-border font-mono" required min="0" />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="border-border">Cancel</Button>
              <Button type="submit" disabled={createProduct.isPending || updateProduct.isPending} className="bg-primary hover:bg-accent text-white">
                {(createProduct.isPending || updateProduct.isPending) && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Save Item
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ─── SERVICES TAB ─────────────────────────────────────────────────────────────
function ServicesTab() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const { data: services, isLoading } = useListServices();
  const createService = useCreateService();
  const updateService = useUpdateService();
  const deleteService = useDeleteService();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [unit, setUnit] = useState("hour");

  const openAdd = () => {
    setEditing(null);
    setName(""); setCategory(""); setPrice(""); setUnit("hour");
    setIsModalOpen(true);
  };

  const openEdit = (s: Service) => {
    setEditing(s);
    setName(s.name); setCategory(s.category);
    setPrice(s.pricePerUnit.toString()); setUnit(s.unit);
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { name, category, pricePerUnit: Number(price), unit };
    const onSuccess = () => {
      queryClient.invalidateQueries({ queryKey: getListServicesQueryKey() });
      setIsModalOpen(false);
    };
    if (editing) {
      updateService.mutate({ id: editing.id, data: payload }, { onSuccess });
    } else {
      createService.mutate({ data: payload }, { onSuccess });
    }
  };

  const handleDelete = (id: number) => {
    if (!confirm("Remove this service?")) return;
    deleteService.mutate({ id }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListServicesQueryKey() }),
    });
  };

  const filtered = services?.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center bg-card border border-border rounded-md px-3 py-2 w-full max-w-sm">
          <Search className="w-4 h-4 text-muted-foreground mr-2 shrink-0" />
          <input
            type="text" placeholder="Search services..."
            value={search} onChange={e => setSearch(e.target.value)}
            className="bg-transparent border-none outline-none text-foreground placeholder:text-muted-foreground w-full text-sm font-mono"
          />
        </div>
        <Button onClick={openAdd} className="bg-primary hover:bg-accent text-white shrink-0">
          <Plus className="w-4 h-4 mr-2" /> Add Service
        </Button>
      </div>

      <div className="bg-card border border-border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead>Service Name</TableHead>
              <TableHead>Category</TableHead>
              <TableHead className="text-right">Price (KSh)</TableHead>
              <TableHead>Charged Per</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={5} className="h-32 text-center"><Loader2 className="w-6 h-6 animate-spin text-primary mx-auto" /></TableCell></TableRow>
            ) : filtered?.map(s => (
              <TableRow key={s.id} className="border-border hover:bg-muted/50">
                <TableCell className="font-medium">{s.name}</TableCell>
                <TableCell className="text-muted-foreground text-sm">{s.category}</TableCell>
                <TableCell className="text-right font-mono text-primary font-bold">{s.pricePerUnit}</TableCell>
                <TableCell>
                  <Badge variant="outline" className="border-border text-muted-foreground font-mono text-xs">
                    per {s.unit}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(s)} className="hover:text-primary"><Edit2 className="w-4 h-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(s.id)} className="text-muted-foreground hover:text-primary"><Trash2 className="w-4 h-4" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filtered?.length === 0 && (
              <TableRow><TableCell colSpan={5} className="h-32 text-center text-muted-foreground">No services found.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="bg-card border-border text-foreground sm:max-w-[440px]">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle className="text-xl">{editing ? "Edit Service" : "Add Cyber Service"}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label>Service Name</Label>
                <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Internet Browsing" className="bg-background border-border" required />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Input value={category} onChange={e => setCategory(e.target.value)} placeholder="e.g. Internet, Printing, Scanning" className="bg-background border-border" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Price (KSh)</Label>
                  <Input type="number" value={price} onChange={e => setPrice(e.target.value)} className="bg-background border-border font-mono text-primary" required min="0" step="0.5" />
                </div>
                <div className="space-y-2">
                  <Label>Charged Per</Label>
                  <select
                    value={unit}
                    onChange={e => setUnit(e.target.value)}
                    className="w-full h-10 rounded-md border border-border bg-background px-3 text-sm text-foreground font-mono focus:outline-none focus:ring-2 focus:ring-primary"
                    required
                  >
                    {UNIT_OPTIONS.map(u => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>
              </div>
              {price && (
                <div className="p-3 bg-background border border-border rounded-md text-sm text-center text-muted-foreground">
                  Rate: <span className="font-mono text-primary font-bold">KSh {price}</span> per {unit}
                </div>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="border-border">Cancel</Button>
              <Button type="submit" disabled={createService.isPending || updateService.isPending} className="bg-primary hover:bg-accent text-white">
                {(createService.isPending || updateService.isPending) && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Save Service
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
