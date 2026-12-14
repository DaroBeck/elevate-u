"use client";
import { SignInButton, useAuth } from "@clerk/nextjs";
import { useEffect, useState } from "react";

export function PreviewInboxSignIn() {
  const {isLoaded,isSignedIn,getToken}=useAuth();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  async function open() {
    setBusy(true);setError("");
    try {
      const token=await getToken({skipCache:true});
      if(!token)throw new Error("Sign in to ElevateU before opening the inbox.");
      const r=await fetch("/api/staff-preview-session",{method:"POST",cache:"no-store",redirect:"error",headers:{Authorization:"Bearer "+token}});
      if(!r.ok)throw new Error("Couldn’t verify your preview sign-in.");
      window.location.reload();
    } catch(e) {
      setError(e instanceof Error?e.message:"Couldn’t open the inbox.");
      setBusy(false);
    }
  }
  const button="inline-flex min-h-11 items-center rounded-xl border border-accent px-4 text-sm font-semibold text-accent disabled:opacity-50";
  return <section className="mx-auto my-12 max-w-lg rounded-2xl border border-[var(--surface-border)] p-6">
    <h1 className="text-2xl font-bold">Resource inbox preview</h1>
    <p className="my-3 text-sm text-secondary">This inbox is only available to staff accounts on the private preview.</p>
    {!isLoaded?<p role="status">Checking your sign-in…</p>:isSignedIn?
      <button className={button} type="button" onClick={()=>void open()} disabled={busy}>{busy?"Opening inbox…":"Open staff inbox"}</button>:
      <SignInButton mode="modal" forceRedirectUrl="/staff/resource-reports"><button className={button} type="button">Sign in</button></SignInButton>}
    {error&&<p role="alert" className="mt-3 text-sm">{error}</p>}
  </section>;
}

/** Keep the verified, short-lived preview proof fresh while reviewing a report. */
export function PreviewInboxHeartbeat(){
  const {isLoaded,isSignedIn,getToken}=useAuth();
  useEffect(()=>{
    if(!isLoaded)return;
    if(!isSignedIn){void fetch("/api/staff-preview-session",{method:"DELETE",cache:"no-store"}).catch(()=>{});return;}
    let alive=true;
    const refresh=async()=>{
      try{
        if(document.hidden)return;
        const token=await getToken();
        if(alive&&token)await fetch("/api/staff-preview-session",{method:"POST",cache:"no-store",redirect:"error",headers:{Authorization:"Bearer "+token}});
      }catch{ /* Next visit verifies again. */ }
    };
    void refresh();
    const timer=window.setInterval(()=>void refresh(),20000);
    document.addEventListener("visibilitychange",refresh);
    return()=>{alive=false;window.clearInterval(timer);document.removeEventListener("visibilitychange",refresh);};
  },[isLoaded,isSignedIn,getToken]);
  return null;
}
