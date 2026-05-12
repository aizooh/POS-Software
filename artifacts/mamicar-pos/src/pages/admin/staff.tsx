import { useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { useListStaff, useCreateStaff, useDeleteStaff, useUpdateStaffPin, getListStaffQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { UserPlus, ShieldAlert, User, KeyRound, Trash2, Loader2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

export default function Staff() {
  const { data: staff, isLoading } = useListStaff();
  const queryClient = useQueryClient();
  
  const createStaff = useCreateStaff();
  const deleteStaff = useDeleteStaff();
  const updatePin = useUpdateStaffPin();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditPinOpen, setIsEditPinOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);

  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [error, setError] = useState("");

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin !== confirmPin) {
      setError("PINs do not match");
      return;
    }
    if (pin.length !== 4) {
      setError("PIN must be 4 digits");
      return;
    }

    createStaff.mutate({ data: { name, pin } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListStaffQueryKey() });
        setIsAddOpen(false);
        setName("");
        setPin("");
        setConfirmPin("");
        setError("");
      }
    });
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin !== confirmPin) {
      setError("PINs do not match");
      return;
    }
    if (pin.length !== 4) {
      setError("PIN must be 4 digits");
      return;
    }
    if (!selectedUserId) return;

    updatePin.mutate({ id: selectedUserId, data: { pin } }, {
      onSuccess: () => {
        setIsEditPinOpen(false);
        setPin("");
        setConfirmPin("");
        setError("");
      }
    });
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to remove this staff member?")) {
      deleteStaff.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListStaffQueryKey() });
        }
      });
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Staff Management</h2>
            <p className="text-muted-foreground mt-1">Manage POS attendants and PIN access.</p>
          </div>
          <Button onClick={() => setIsAddOpen(true)} className="bg-primary hover:bg-accent text-white">
            <UserPlus className="w-4 h-4 mr-2" /> Add Attendant
          </Button>
        </div>

        {isLoading ? (
          <div className="flex h-32 items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {staff?.map((user) => (
              <Card key={user.id} className="bg-card border-border overflow-hidden">
                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                      {user.role === 'admin' ? (
                        <ShieldAlert className="w-6 h-6 text-primary" />
                      ) : (
                        <User className="w-6 h-6 text-muted-foreground" />
                      )}
                    </div>
                    {user.role !== 'admin' && (
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(user.id)} className="text-muted-foreground hover:text-primary hover:bg-primary/10 -mt-2 -mr-2">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg text-foreground truncate">{user.name}</h3>
                    <p className="text-sm text-muted-foreground capitalize">{user.role}</p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-border flex items-center justify-between">
                    <div className="flex items-center gap-2 text-muted-foreground font-mono">
                      <KeyRound className="w-4 h-4" />
                      <span>●●●●</span>
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => {
                        setSelectedUserId(user.id);
                        setPin("");
                        setConfirmPin("");
                        setError("");
                        setIsEditPinOpen(true);
                      }}
                      className="border-border hover:bg-muted text-xs"
                    >
                      Reset PIN
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="bg-card border-border text-foreground sm:max-w-[400px]">
          <form onSubmit={handleAddSubmit}>
            <DialogHeader>
              <DialogTitle>Add New Attendant</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input id="name" value={name} onChange={e => setName(e.target.value)} className="bg-background border-border" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pin">4-Digit PIN</Label>
                <Input id="pin" type="password" maxLength={4} pattern="\d{4}" value={pin} onChange={e => setPin(e.target.value)} className="bg-background border-border font-mono text-center tracking-widest text-lg" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPin">Confirm PIN</Label>
                <Input id="confirmPin" type="password" maxLength={4} pattern="\d{4}" value={confirmPin} onChange={e => setConfirmPin(e.target.value)} className="bg-background border-border font-mono text-center tracking-widest text-lg" required />
              </div>
              {error && <p className="text-primary text-sm font-medium">{error}</p>}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)} className="border-border text-foreground hover:bg-muted">Cancel</Button>
              <Button type="submit" disabled={createStaff.isPending} className="bg-primary hover:bg-accent text-white">
                {createStaff.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Create
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditPinOpen} onOpenChange={setIsEditPinOpen}>
        <DialogContent className="bg-card border-border text-foreground sm:max-w-[400px]">
          <form onSubmit={handlePinSubmit}>
            <DialogHeader>
              <DialogTitle>Reset Staff PIN</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="newpin">New 4-Digit PIN</Label>
                <Input id="newpin" type="password" maxLength={4} pattern="\d{4}" value={pin} onChange={e => setPin(e.target.value)} className="bg-background border-border font-mono text-center tracking-widest text-lg" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cnewpin">Confirm New PIN</Label>
                <Input id="cnewpin" type="password" maxLength={4} pattern="\d{4}" value={confirmPin} onChange={e => setConfirmPin(e.target.value)} className="bg-background border-border font-mono text-center tracking-widest text-lg" required />
              </div>
              {error && <p className="text-primary text-sm font-medium">{error}</p>}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsEditPinOpen(false)} className="border-border text-foreground hover:bg-muted">Cancel</Button>
              <Button type="submit" disabled={updatePin.isPending} className="bg-primary hover:bg-accent text-white">
                {updatePin.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Update PIN
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
