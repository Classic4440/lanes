import { useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { getSupabaseClient } from "@/lib/supabase";
import { Button } from "@/components/ui/button";

type Mode = "sign-in" | "sign-up" | "reset" | "update-password";

export function AccountControl() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("sign-in");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};
    try {
      const client = getSupabaseClient();
      void client.auth.getSession().then(({ data, error: sessionError }) => {
        if (!active) return;
        if (sessionError) setError(sessionError.message);
        setSession(data.session);
        setReady(true);
        window.dispatchEvent(new Event("lanes-auth-changed"));
      }).catch((cause: unknown) => {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : "Could not load account session.");
        setReady(true);
      });
      const { data } = client.auth.onAuthStateChange((event, nextSession) => {
        if (!active) return;
        setSession(nextSession);
        window.dispatchEvent(new Event("lanes-auth-changed"));
        if (event === "PASSWORD_RECOVERY") {
          setMode("update-password");
          setOpen(true);
          setMessage("Choose a new password for your shared creative-app account.");
          setError("");
        }
      });
      unsubscribe = () => data.subscription.unsubscribe();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Supabase account configuration is missing.";
      Promise.resolve().then(() => {
        if (!active) return;
        setError(message);
        setReady(true);
      });
    }
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const client = getSupabaseClient();
      const normalizedEmail = email.trim().toLowerCase();
      if (mode === "sign-in") {
        const { error: authError } = await client.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (authError) throw authError;
        setMessage("Signed in. Your LANES account is connected to the shared creative-app identity.");
        setOpen(false);
      } else if (mode === "sign-up") {
        const normalizedUsername = username.trim().toLowerCase();
        if (!/^[a-z0-9_-]{3,20}$/.test(normalizedUsername)) {
          throw new Error("Username must be 3–20 characters: lowercase letters, numbers, underscores or hyphens.");
        }
        if (password.length < 8) throw new Error("Use a password with at least 8 characters.");
        const { data, error: authError } = await client.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            data: { username: normalizedUsername },
            emailRedirectTo: window.location.origin,
          },
        });
        if (authError) throw authError;
        if (!data.session) {
          setMessage("Account created. Check your email and confirm it before signing in.");
          setMode("sign-in");
          setPassword("");
        } else {
          setMessage("Account created and signed in.");
          setOpen(false);
        }
      } else if (mode === "reset") {
        const { error: authError } = await client.auth.resetPasswordForEmail(normalizedEmail, {
          redirectTo: window.location.origin,
        });
        if (authError) throw authError;
        setMessage("Password recovery instructions have been sent if that account exists.");
        setMode("sign-in");
      } else {
        if (password.length < 8) throw new Error("Use a password with at least 8 characters.");
        const { error: authError } = await client.auth.updateUser({ password });
        if (authError) throw authError;
        setMessage("Password updated successfully.");
        setPassword("");
        setMode("sign-in");
        setOpen(false);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Authentication failed.");
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    setBusy(true);
    setError("");
    try {
      const { error: authError } = await getSupabaseClient().auth.signOut();
      if (authError) throw authError;
      setMessage("Signed out of LANES.");
      setOpen(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sign-out failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button type="button" size="sm" variant="ghost" className="h-7" disabled={!ready} onClick={() => setOpen(true)}>
        {session?.user.email ?? (ready ? "Sign in" : "Account…")}
      </Button>
      {message && !open ? <span className="sr-only" role="status">{message}</span> : null}
      {open ? (
        <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/70 p-4 pt-[10vh]" onPointerDown={(event) => event.target === event.currentTarget && setOpen(false)}>
          <section role="dialog" aria-modal="true" aria-labelledby="lanes-account-title" className="w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-2xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 id="lanes-account-title" className="font-display text-lg font-semibold">LANES account</h2>
                <p className="mt-1 text-xs text-muted-foreground">Uses the shared Supabase identity for NoteLab2 and CAM Studio.</p>
              </div>
              <button type="button" aria-label="Close account dialog" className="text-muted-foreground hover:text-foreground" onClick={() => setOpen(false)}>✕</button>
            </div>
            {session && mode !== "update-password" ? (
              <div className="space-y-4">
                <div className="rounded-lg border border-border bg-background p-3">
                  <p className="text-xs text-muted-foreground">Signed in as</p>
                  <p className="break-all text-sm font-medium">{session.user.email}</p>
                </div>
                <Button type="button" className="w-full" disabled={busy} onClick={() => void signOut()}>{busy ? "Signing out…" : "Sign out"}</Button>
              </div>
            ) : (
              <form className="space-y-3" onSubmit={(event) => void submit(event)}>
                {mode === "update-password" ? (
                  <p className="border-b border-border pb-3 text-sm font-medium">Set a new password</p>
                ) : (
                  <div className="flex gap-2 border-b border-border pb-3">
                    <button type="button" className={mode === "sign-in" ? "text-sm font-semibold text-foreground" : "text-sm text-muted-foreground"} onClick={() => { setMode("sign-in"); setError(""); setMessage(""); }}>Sign in</button>
                    <button type="button" className={mode === "sign-up" ? "text-sm font-semibold text-foreground" : "text-sm text-muted-foreground"} onClick={() => { setMode("sign-up"); setError(""); setMessage(""); }}>Create account</button>
                    <button type="button" className={mode === "reset" ? "ml-auto text-sm font-semibold text-foreground" : "ml-auto text-sm text-muted-foreground"} onClick={() => { setMode("reset"); setError(""); setMessage(""); }}>Reset password</button>
                  </div>
                )}
                {mode === "sign-up" ? (
                  <label className="block space-y-1 text-sm">
                    <span>Username</span>
                    <input required minLength={3} maxLength={20} pattern="[a-zA-Z0-9_-]{3,20}" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} className="h-10 w-full rounded-md border border-border bg-background px-3 outline-none focus:border-primary" />
                  </label>
                ) : null}
                {mode !== "update-password" ? (
                  <label className="block space-y-1 text-sm">
                    <span>Email address</span>
                    <input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="h-10 w-full rounded-md border border-border bg-background px-3 outline-none focus:border-primary" />
                  </label>
                ) : null}
                {mode !== "reset" ? (
                  <label className="block space-y-1 text-sm">
                    <span>{mode === "update-password" ? "New password" : "Password"}</span>
                    <input required type="password" minLength={8} autoComplete={mode === "sign-up" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} className="h-10 w-full rounded-md border border-border bg-background px-3 outline-none focus:border-primary" />
                  </label>
                ) : null}
                {error ? <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-2 text-sm text-destructive">{error}</p> : null}
                {message ? <p role="status" className="rounded-md border border-border p-2 text-sm">{message}</p> : null}
                <Button type="submit" className="w-full" disabled={busy}>{busy ? "Please wait…" : mode === "sign-in" ? "Sign in" : mode === "sign-up" ? "Create account" : mode === "reset" ? "Send recovery email" : "Update password"}</Button>
                <p className="text-xs leading-relaxed text-muted-foreground">Your LANES session is separate from sessions on other domains. Use the same email and password across the creative apps; CAM OS remains separate.</p>
              </form>
            )}
          </section>
        </div>
      ) : null}
    </>
  );
}
