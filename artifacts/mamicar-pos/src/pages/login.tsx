import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useListAuthUsers, useLogin } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { User as UserIcon, ShieldAlert, Loader2 } from "lucide-react";
import type { AuthUser } from "@workspace/api-client-react/src/generated/api.schemas";

export default function Login() {
  const [location, setLocation] = useLocation();
  const { user, setUser } = useAuth();
  
  const { data: users, isLoading: usersLoading } = useListAuthUsers();
  const loginMutation = useLogin();
  
  const [selectedUser, setSelectedUser] = useState<AuthUser | null>(null);
  const [pin, setPin] = useState("");
  const [shake, setShake] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      if (user.role === "admin") setLocation("/admin/dashboard");
      else setLocation("/pos");
    }
  }, [user, setLocation]);

  useEffect(() => {
    if (pin.length === 4) {
      handleLogin(pin);
    }
  }, [pin]);

  const handleLogin = (enteredPin: string) => {
    if (!selectedUser) return;
    
    loginMutation.mutate({
      data: {
        userId: selectedUser.id,
        pin: enteredPin
      }
    }, {
      onSuccess: (session) => {
        setUser(session.user);
        if (session.user.role === "admin") {
          setLocation("/admin/dashboard");
        } else {
          setLocation("/pos");
        }
      },
      onError: () => {
        setShake(true);
        setErrorMsg("Invalid PIN");
        setTimeout(() => {
          setShake(false);
          setPin("");
          setErrorMsg("");
        }, 1500);
      }
    });
  };

  const handleKeyClick = (num: string) => {
    if (pin.length < 4) {
      setPin(prev => prev + num);
    }
  };

  const handleBackspace = () => {
    setPin(prev => prev.slice(0, -1));
  };

  const handleClear = () => {
    setPin("");
  };

  if (usersLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="animate-spin text-primary w-8 h-8" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="mb-12 text-center">
        <div className="flex items-center justify-center gap-4 mb-4">
          <div className="w-16 h-16 bg-primary text-white flex items-center justify-center font-bold text-3xl rounded-lg">
            M
          </div>
          <h1 className="text-4xl font-bold tracking-widest text-foreground">MAMICAR</h1>
        </div>
        <p className="text-muted-foreground uppercase tracking-widest text-sm">Cyber & Accessories</p>
      </div>

      {!selectedUser ? (
        <div className="w-full max-w-4xl">
          <h2 className="text-2xl font-semibold mb-8 text-center text-foreground">Select User</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {users?.map(u => (
              <button
                key={u.id}
                onClick={() => setSelectedUser(u)}
                className="bg-card border border-border p-6 rounded-xl hover:border-primary hover:bg-card/80 transition-all flex flex-col items-center gap-4 group"
              >
                <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                  {u.role === 'admin' ? (
                    <ShieldAlert className="w-8 h-8 text-primary" />
                  ) : (
                    <UserIcon className="w-8 h-8 text-muted-foreground group-hover:text-primary transition-colors" />
                  )}
                </div>
                <div className="text-center">
                  <p className="font-semibold text-lg text-foreground">{u.name}</p>
                  <p className="text-sm text-muted-foreground capitalize">{u.role}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className={`w-full max-w-md bg-card border border-border rounded-2xl p-8 ${shake ? 'animate-[shake_0.5s_ease-in-out]' : ''}`}>
          <div className="flex items-center justify-between mb-8">
            <button 
              onClick={() => { setSelectedUser(null); setPin(""); setErrorMsg(""); }}
              className="text-muted-foreground hover:text-foreground text-sm font-medium"
            >
              ← Back
            </button>
            <div className="text-center">
              <p className="text-sm text-muted-foreground uppercase tracking-wider">Signing in as</p>
              <p className="font-bold text-lg text-foreground">{selectedUser.name}</p>
            </div>
            <div className="w-12"></div> {/* spacer */}
          </div>

          <div className="flex justify-center gap-4 mb-8">
            {[...Array(4)].map((_, i) => (
              <div 
                key={i} 
                className={`w-4 h-4 rounded-full ${i < pin.length ? 'bg-primary' : 'bg-muted border border-border'}`}
              />
            ))}
          </div>

          {errorMsg && (
            <p className="text-center text-primary font-medium mb-4">{errorMsg}</p>
          )}

          <div className="grid grid-cols-3 gap-4 max-w-[280px] mx-auto">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
              <button
                key={num}
                onClick={() => handleKeyClick(num.toString())}
                className="h-16 rounded-xl bg-muted hover:bg-muted/80 text-foreground font-mono text-2xl font-medium transition-colors"
              >
                {num}
              </button>
            ))}
            <button
              onClick={handleClear}
              className="h-16 rounded-xl text-muted-foreground hover:text-foreground font-medium text-sm transition-colors"
            >
              CLEAR
            </button>
            <button
              onClick={() => handleKeyClick("0")}
              className="h-16 rounded-xl bg-muted hover:bg-muted/80 text-foreground font-mono text-2xl font-medium transition-colors"
            >
              0
            </button>
            <button
              onClick={handleBackspace}
              className="h-16 rounded-xl text-muted-foreground hover:text-foreground font-medium text-sm transition-colors"
            >
              ⌫
            </button>
          </div>
          
          {loginMutation.isPending && (
            <div className="mt-6 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
