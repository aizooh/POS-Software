import { useState } from "react";
import { useListAuthUsers } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import type { AuthUser, User } from "@workspace/api-client-react";

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "DEL"];

export default function Login() {
  const { data: users = [], isLoading } = useListAuthUsers();
  const { setUser } = useAuth();
  const [selected, setSelected] = useState<AuthUser | null>(null);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleDigit(d: string) {
    if (d === "DEL") {
      setPin((p) => p.slice(0, -1));
      setError("");
      return;
    }
    if (d === "") return;
    if (pin.length >= 4) return;
    setPin((p) => p + d);
    setError("");
  }

  async function handleSubmit() {
    if (pin.length !== 4 || !selected) return;
    setSubmitting(true);
    setError("");
    try {
      const resp = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: selected.id, pin }),
      });
      if (!resp.ok) {
        setError("Incorrect PIN. Try again.");
        setPin("");
        setSubmitting(false);
        return;
      }
      const data = await resp.json() as { user: User };
      setUser(data.user);
    } catch {
      setError("Connection error. Try again.");
      setSubmitting(false);
    }
  }

  const admins = users.filter((u) => u.role === "admin");
  const attendants = users.filter((u) => u.role === "attendant");

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-foreground" style={{ fontFamily: "'Syne', sans-serif" }}>
          Mamicar
        </h1>
        <p className="text-muted-foreground text-sm font-mono mt-1">Cyber & Accessories POS</p>
      </div>

      {!selected ? (
        <div className="w-full max-w-md">
          <p className="text-muted-foreground text-xs font-mono uppercase tracking-widest mb-4 text-center">
            Select your account
          </p>
          {isLoading ? (
            <div className="text-center text-muted-foreground text-sm font-mono">Loading...</div>
          ) : (
            <div className="space-y-4">
              {admins.length > 0 && (
                <div>
                  <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-2">Admin</p>
                  <div className="grid gap-2">
                    {admins.map((u) => (
                      <button
                        key={u.id}
                        onClick={() => { setSelected(u); setPin(""); setError(""); }}
                        className="w-full py-3 px-4 rounded-lg border border-border bg-card hover:border-primary hover:bg-accent transition-colors text-left text-sm font-medium text-foreground"
                      >
                        {u.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {attendants.length > 0 && (
                <div>
                  <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-2">Attendants</p>
                  <div className="grid gap-2">
                    {attendants.map((u) => (
                      <button
                        key={u.id}
                        onClick={() => { setSelected(u); setPin(""); setError(""); }}
                        className="w-full py-3 px-4 rounded-lg border border-border bg-card hover:border-primary hover:bg-accent transition-colors text-left text-sm font-medium text-foreground"
                      >
                        {u.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="w-full max-w-xs">
          <button
            onClick={() => { setSelected(null); setPin(""); setError(""); }}
            className="mb-6 text-xs font-mono text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
          >
            Back
          </button>
          <p className="text-center text-foreground font-semibold mb-1">{selected.name}</p>
          <p className="text-center text-muted-foreground text-xs font-mono mb-6">Enter 4-digit PIN</p>

          <div className="flex justify-center gap-3 mb-6">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className={`w-4 h-4 rounded-full border-2 transition-colors ${
                  pin.length > i
                    ? "bg-primary border-primary"
                    : "border-muted-foreground"
                }`}
              />
            ))}
          </div>

          {error && (
            <p className="text-center text-red-500 text-xs font-mono mb-4">{error}</p>
          )}

          <div className="grid grid-cols-3 gap-3 mb-4">
            {DIGITS.map((d, i) => (
              <button
                key={i}
                onClick={() => handleDigit(d)}
                disabled={d === "" || submitting}
                className={`aspect-square rounded-lg text-lg font-semibold transition-colors ${
                  d === ""
                    ? "invisible"
                    : d === "DEL"
                    ? "bg-muted text-muted-foreground hover:bg-accent hover:text-foreground text-sm"
                    : "bg-card border border-border hover:border-primary hover:bg-accent text-foreground"
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          <button
            onClick={handleSubmit}
            disabled={pin.length !== 4 || submitting}
            className="w-full py-3 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 disabled:opacity-40 transition-opacity"
          >
            {submitting ? "Signing in..." : "Sign In"}
          </button>
        </div>
      )}
    </div>
  );
}
