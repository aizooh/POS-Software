import { useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { useListProducts, useCreateProduct, useUpdateProduct, useDeleteProduct } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Edit2, Trash2, Loader2 } from "lucide-react";
import type { Product } from "@workspace/api-client-react/src/generated/api.schemas";
import { useQueryClient } from "@tanstack/react-query";
import { getListProductsQueryKey } from "@workspace/api-client-react";

export default function Stock() {
  const [search, setSearch] = useState("");
  const { data: products, isLoading } = useListProducts();
  const queryClient = useQueryClient();
  
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  
  // Form State
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [buyingPrice, setBuyingPrice] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [threshold, setThreshold] = useState("5");

  const openAddModal = () => {
    setEditingProduct(null);
    setName("");
    setCategory("");
    setBuyingPrice("");
    setSellingPrice("");
    setQuantity("");
    setThreshold("5");
    setIsModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setName(p.name);
    setCategory(p.category);
    setBuyingPrice(p.buyingPrice.toString());
    setSellingPrice(p.sellingPrice.toString());
    setQuantity(p.quantity.toString());
    setThreshold(p.lowStockThreshold.toString());
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name,
      category,
      buyingPrice: Number(buyingPrice),
      sellingPrice: Number(sellingPrice),
      quantity: Number(quantity),
      lowStockThreshold: Number(threshold)
    };

    if (editingProduct) {
      updateProduct.mutate(
        { id: editingProduct.id, data: payload },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
            setIsModalOpen(false);
          }
        }
      );
    } else {
      createProduct.mutate(
        { data: payload },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
            setIsModalOpen(false);
          }
        }
      );
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this product?")) {
      deleteProduct.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        }
      });
    }
  };

  const bp = Number(buyingPrice) || 0;
  const sp = Number(sellingPrice) || 0;
  const profit = sp - bp;
  const margin = bp > 0 ? ((profit / bp) * 100).toFixed(1) : 0;

  const filteredProducts = products?.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) || 
    p.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Stock Management</h2>
            <p className="text-muted-foreground mt-1">Manage products and inventory levels.</p>
          </div>
          <Button onClick={openAddModal} className="bg-primary hover:bg-accent text-white">
            <Plus className="w-4 h-4 mr-2" /> Add Product
          </Button>
        </div>

        <div className="flex items-center bg-card border border-border rounded-md px-3 py-2 w-full max-w-sm">
          <Search className="w-4 h-4 text-muted-foreground mr-2" />
          <input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-transparent border-none outline-none text-foreground placeholder:text-muted-foreground w-full text-sm font-mono"
          />
        </div>

        <div className="bg-card border border-border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead>Product</TableHead>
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
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-primary mx-auto" />
                  </TableCell>
                </TableRow>
              ) : filteredProducts?.map(p => {
                const pProfit = p.sellingPrice - p.buyingPrice;
                const pMargin = p.buyingPrice > 0 ? ((pProfit / p.buyingPrice) * 100).toFixed(0) : 0;
                let stockColor = "bg-green-500/10 text-green-500 border-green-500/20";
                if (p.quantity <= 3) stockColor = "bg-primary/10 text-primary border-primary/20";
                else if (p.quantity <= 8) stockColor = "bg-orange-500/10 text-orange-500 border-orange-500/20";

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
                      <Badge variant="outline" className={`font-mono ${stockColor}`}>
                        {p.quantity}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="icon" onClick={() => openEditModal(p)} className="hover:text-primary">
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(p.id)} className="text-muted-foreground hover:text-primary">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {filteredProducts?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                    No products found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="bg-card border-border text-foreground sm:max-w-[500px]">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle className="text-xl">{editingProduct ? 'Edit Product' : 'Add Product'}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Product Name</Label>
                  <Input id="name" value={name} onChange={e => setName(e.target.value)} className="bg-background border-border" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Input id="category" value={category} onChange={e => setCategory(e.target.value)} className="bg-background border-border" required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="bp">Buying Price (KSh)</Label>
                  <Input id="bp" type="number" value={buyingPrice} onChange={e => setBuyingPrice(e.target.value)} className="bg-background border-border font-mono" required min="0" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sp">Selling Price (KSh)</Label>
                  <Input id="sp" type="number" value={sellingPrice} onChange={e => setSellingPrice(e.target.value)} className="bg-background border-border font-mono text-primary" required min="0" />
                </div>
              </div>

              {(bp > 0 && sp > 0) && (
                <div className="p-3 bg-background border border-border rounded-md text-sm text-center">
                  Profit per unit: <span className="font-mono text-green-500 font-bold">KSh {profit}</span> <span className="text-muted-foreground">· {margin}% margin</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="qty">Quantity</Label>
                  <Input id="qty" type="number" value={quantity} onChange={e => setQuantity(e.target.value)} className="bg-background border-border font-mono" required min="0" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="threshold">Low Stock Alert At</Label>
                  <Input id="threshold" type="number" value={threshold} onChange={e => setThreshold(e.target.value)} className="bg-background border-border font-mono" required min="0" />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="border-border text-foreground hover:bg-muted">Cancel</Button>
              <Button type="submit" disabled={createProduct.isPending || updateProduct.isPending} className="bg-primary hover:bg-accent text-white">
                {(createProduct.isPending || updateProduct.isPending) && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Save Product
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
