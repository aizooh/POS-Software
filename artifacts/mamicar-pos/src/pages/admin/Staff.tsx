import { useState } from "react";
import Sidebar from "@/components/Sidebar";
import {
  useListStaff,
  useCreateStaff,
  useUpdateStaffPin,
  useDeleteStaff,
  getListStaffQueryKey,
} from "@workspace/api-client-react";
import type { User } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-card border border-card-border rounded-lg w-full max-w-sm">
        <div className="px-5 py-4 border-b border-card-border flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-lg leading-none">x</button>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

const inputClass = "w-full bg-muted border border-border rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary placeholder:text-muted-foreground font-mono tracking-widest";
const labelClass = "block text-xs font-mono text-muted-foreground mb-1";

export default function Staff() {
  const qc = useQueryClient();
  const { data: staff = [], isLoading } = useListStaff();
  const createStaff = useCreateStaff();
  const updatePin = useUpdateStaffPin();
  const deleteStaff = useDeleteStaff();

  const [showAdd, setShowAdd] = useState(false);
  const [pinModal, setPinModal] = useState<User | null>(null);
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const invalidate = () => qc.invalidateQueries({ queryKey: getListStaffQueryKey() });

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (pin.length !== 4) { setError("PIN must be exactly 4 digits"); return; }
    if (pin !== pin2) { setError("PINs do not match"); return; }
    setSaving(true);
    try {
      await createStaff.mutateAsync({ data: { name, pin } });
      invalidate();
      setShowAdd(false);
      setName(""); setPin(""); setPin2("");
    } catch {
      setError("Failed to create staff member");
    } finally {
      setSaving(false);
    }
  }

  async function handlePinChange(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (pin.length !== 4) { setError("PIN must be exactly 4 digits"); return; }
    if (pin !== pin2) { setError("PINs do not match"); return; }
    setSaving(true);
    try {
      await updatePin.mutateAsync({ id: pinModal!.id, data: { pin } });
      setPinModal(null);
      setPin(""); setPin2("");
    } catch {
      setError("Failed to update PIN");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate(user: User) {
    if (!confirm(`Deactivate ${user.name}?`)) return;
    await deleteStaff.mutateAsync({ id: user.id });
    invalidate();
  }

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 p-6 overflow-auto">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-foreground">Staff</h2>
            <p className="text-sm text-muted-foreground font-mono mt-0.5">Manage attendants & admins</p>
          </div>
          <button onClick={() => { setShowAdd(true); setError(""); setName(""); setPin(""); setPin2(""); }} className="px-4 py-2 bg-primary text-primary-foreground text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity">
            + Add Staff
          </button>
        </div>

        {isLoading ? (
          <div className="text-muted-foreground text-sm font-mono">Loading...</div>
        ) : (
          <div className="bg-card border border-card-border rounded-lg overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  {["Name", "Role", "Status", "Added", ""].map((h) => (
                    <th key={h} className="text-left px-5 py-3 text-[11px] font-mono uppercase tracking-widest text-muted-foreground">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {staff.length === 0 ? (
                  <tr><td colSpan={5} className="px-5 py-8 text-center text-muted-foreground text-sm font-mono">No staff members</td></tr>
                ) : staff.map((u) => (
                  <tr key={u.id} className="border-b border-border/50 hover:bg-muted/20">
                    <td className="px-5 py-3 font-medium text-foreground">{u.name}</td>
                    <td className="px-5 py-3">
                      <span className={`text-xs font-mono px-2 py-0.5 rounded ${u.role === "admin" ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`text-xs font-mono ${u.isActive ? "text-green-500" : "text-muted-foreground line-through"}`}>
                        {u.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs font-mono text-muted-foreground">
                      {new Date(u.createdAt).toLocaleDateString("en-KE")}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <button onClick={() => { setPinModal(u); setPin(""); setPin2(""); setError(""); }} className="text-xs font-mono text-muted-foreground hover:text-primary transition-colors">
                          Change PIN
                        </button>
                        {u.isActive && u.role !== "admin" && (
                          <button onClick={() => handleDeactivate(u)} className="text-xs font-mono text-red-500 hover:text-red-400 transition-colors">
                            Deactivate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {showAdd && (
        <Modal title="Add Staff Member" onClose={() => setShowAdd(false)}>
          <form onSubmit={handleAdd} className="space-y-3">
            <div>
              <label className={labelClass}>Full Name</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full bg-muted border border-border rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary placeholder:text-muted-foreground" placeholder="Jane Wanjiku" />
            </div>
            <div>
              <label className={labelClass}>4-Digit PIN</label>
              <input required type="password" inputMode="numeric" maxLength={4} pattern="\d{4}" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} className={inputClass} placeholder="••••" />
            </div>
            <div>
              <label className={labelClass}>Confirm PIN</label>
              <input required type="password" inputMode="numeric" maxLength={4} pattern="\d{4}" value={pin2} onChange={(e) => setPin2(e.target.value.replace(/\D/g, ""))} className={inputClass} placeholder="••••" />
            </div>
            {error && <p className="text-red-500 text-xs font-mono">{error}</p>}
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setShowAdd(false)} className="flex-1 py-2 rounded-md border border-border text-sm text-muted-foreground hover:text-foreground transition-colors">Cancel</button>
              <button type="submit" disabled={saving} className="flex-1 py-2 rounded-md bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity">
                {saving ? "Saving..." : "Add"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {pinModal && (
        <Modal title={`Change PIN — ${pinModal.name}`} onClose={() => setPinModal(null)}>
          <form onSubmit={handlePinChange} className="space-y-3">
            <div>
              <label className={labelClass}>New 4-Digit PIN</label>
              <input required type="password" inputMode="numeric" maxLength={4} pattern="\d{4}" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} className={inputClass} placeholder="••••" />
            </div>
            <div>
              <label className={labelClass}>Confirm PIN</label>
              <input required type="password" inputMode="numeric" maxLength={4} pattern="\d{4}" value={pin2} onChange={(e) => setPin2(e.target.value.replace(/\D/g, ""))} className={inputClass} placeholder="••••" />
            </div>
            {error && <p className="text-red-500 text-xs font-mono">{error}</p>}
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setPinModal(null)} className="flex-1 py-2 rounded-md border border-border text-sm text-muted-foreground hover:text-foreground transition-colors">Cancel</button>
              <button type="submit" disabled={saving} className="flex-1 py-2 rounded-md bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity">
                {saving ? "Saving..." : "Update"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
