"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase";
import {
  Activity, ArrowUpRight, Building2, CalendarDays, Check, ChevronDown, Clock,
  CircleHelp, Command, Home, LayoutDashboard, LogOut, Plus, Search,
  MapPin, Settings2, Sparkles, Target, Users, Wallet, X
} from "lucide-react";

type Lead = {
  id: string; full_name: string; email: string | null; phone: string | null;
  preferred_city: string | null; preferred_locality: string | null; property_type: string | null;
  bedrooms: number | null; budget_min_inr: number | null; budget_max_inr: number | null; status: string;
  created_at: string;
};
type Property = {
  id: string; title: string; city: string; locality: string;
  property_type: string; bedrooms: number; bathrooms?: number | null; area_sqft?: number | null;
  description?: string | null; price_inr: number; status: string;
};
type Section = "Overview" | "Leads" | "Properties" | "Matches" | "Appointments" | "Follow-ups" | "Activity";

function csvCell(value: unknown) {
  const text = value == null ? "" : String(value);
  const safeText = typeof value === "string" && /^[=+\-@\t\r]/.test(text) ? "'" + text : text;
  return '"' + safeText.replace(/"/g, '""') + '"';
}

const money = (value: number | null | undefined) =>
  value == null ? "—" : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);

export default function HomePage() {
  const supabase = useMemo(() => createClient(), []);
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<Section>("Overview");
  const [leads, setLeads] = useState<Lead[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [followUps, setFollowUps] = useState<any[]>([]);
  const [leadActivity, setLeadActivity] = useState<any[]>([]);
  const [draftLeadId, setDraftLeadId] = useState("");
  const [draftPropertyId, setDraftPropertyId] = useState("");
  const [draftChannel, setDraftChannel] = useState("whatsapp");
  const [draftMessage, setDraftMessage] = useState("");
  const [drafting, setDrafting] = useState(false);
  const [aiMatches, setAiMatches] = useState<Record<string, { propertyId: string; reason: string }[]>>({});
  const [aiMatchingLeadId, setAiMatchingLeadId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [leadStatusFilter, setLeadStatusFilter] = useState("all");
  const [propertyStatusFilter, setPropertyStatusFilter] = useState("all");
  const [modal, setModal] = useState<"lead" | "property" | "appointment" | "followup" | null>(null);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");

  async function loadWorkspace() {
    if (!supabase) return;
    const [l, p, a, f, activity] = await Promise.all([
      supabase.from("leads").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("properties").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("appointments").select("*, leads(full_name), properties(title)").order("scheduled_at", { ascending: true }).limit(100),
      supabase.from("follow_ups").select("*, leads(full_name)").order("due_at", { ascending: true }).limit(100),
      supabase.from("lead_activity").select("*, leads(full_name)").order("created_at", { ascending: false }).limit(200),
    ]);
    if (l.data) setLeads(l.data as Lead[]);
    if (p.data) setProperties(p.data as Property[]);
    if (a.data) setAppointments(a.data);
    if (f.data) setFollowUps(f.data);
    if (activity.data) setLeadActivity(activity.data);
  }

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }

    let active = true;
    let authEventReceived = false;

    // Subscribe before restoring the persisted session so a concurrent auth event
    // cannot be overwritten by a slower getSession() response.
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      authEventReceived = true;
      if (!active) return;
      setSession(next);
      setLoading(false);
      if (next) void loadWorkspace();
      else {
        setLeads([]);
        setProperties([]);
        setAppointments([]);
        setFollowUps([]);
        setLeadActivity([]);
      }
    });

    void supabase.auth.getSession()
      .then(({ data, error }) => {
        if (!active || authEventReceived) return;
        if (error) {
          setNotice("We couldn't restore your session. Please sign in again.");
        }
        setSession(data.session);
        if (data.session) void loadWorkspace();
      })
      .catch(() => {
        if (!active || authEventReceived) return;
        setSession(null);
        setNotice("Unable to restore your session. Check your connection and sign in again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [supabase]);

  async function authenticate(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setSaving(true); setNotice("");
    const result = authMode === "signup"
      ? await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } })
      : await supabase.auth.signInWithPassword({ email, password });
    setSaving(false);
    if (result.error) setNotice(result.error.message);
    else if (authMode === "signup" && !result.data.session) setNotice("Account created. Check your email to confirm, then sign in.");
    else setNotice("Welcome to PropPilot AI.");
  }

  async function addLead(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!supabase || !session?.user) return;
    const f = new FormData(e.currentTarget); setSaving(true);
    const { error } = await supabase.from("leads").insert({
      owner_id: session.user.id, full_name: String(f.get("name")),
      email: String(f.get("email") || "") || null, phone: String(f.get("phone") || "") || null,
      preferred_city: String(f.get("city") || "") || null,
      preferred_locality: String(f.get("locality") || "") || null,
      property_type: String(f.get("property_type") || "") || null,
      bedrooms: f.get("bedrooms") ? Number(f.get("bedrooms")) : null,
      budget_min_inr: f.get("budget_min") ? Number(f.get("budget_min")) : null,
      budget_max_inr: f.get("budget_max") ? Number(f.get("budget_max")) : null,
      status: "new", source: "manual",
    });
    setSaving(false);
    if (error) setNotice(error.message);
    else { setModal(null); setNotice("Lead added successfully."); await loadWorkspace(); }
  }

  function openPropertyEditor(property: Property) {
    setEditingProperty(property);
    setNotice("");
    setModal("property");
  }

  async function addProperty(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!supabase || !session?.user) return;
    const f = new FormData(e.currentTarget); setSaving(true); setNotice("");
    const details = {
      title: String(f.get("title")).trim(), city: String(f.get("city")).trim(),
      locality: String(f.get("locality")).trim(), property_type: String(f.get("type")),
      bedrooms: Number(f.get("bedrooms")), bathrooms: f.get("bathrooms") ? Number(f.get("bathrooms")) : 1,
      area_sqft: f.get("area_sqft") ? Number(f.get("area_sqft")) : null,
      description: String(f.get("description") || "").trim() || null,
      price_inr: Number(f.get("price")),
    };
    const result = editingProperty
      ? await supabase.from("properties").update(details).eq("id", editingProperty.id).eq("owner_id", session.user.id).select("id").maybeSingle()
      : await supabase.from("properties").insert({ ...details, owner_id: session.user.id, status: "available" });
    setSaving(false);
    if (result.error) setNotice(result.error.message);
    else if (editingProperty && !result.data) setNotice("This property could not be updated. Refresh the workspace and try again.");
    else {
      setModal(null);
      setNotice(editingProperty ? "Property updated successfully." : "Property added successfully.");
      setEditingProperty(null);
      await loadWorkspace();
    }
  }

  async function updateLeadStatus(id: string, status: string) {
    if (!supabase || !session?.user) return;
    const { error } = await supabase.from("leads").update({ status }).eq("id", id).eq("owner_id", session.user.id);
    if (error) setNotice(error.message);
    else { setLeads(current => current.map(l => l.id === id ? { ...l, status } : l)); setNotice("Lead status updated."); }
  }

  async function updatePropertyStatus(id: string, status: Property["status"]) {
    if (!supabase || !session?.user) return;
    const { error } = await supabase.from("properties").update({ status }).eq("id", id).eq("owner_id", session.user.id);
    if (error) setNotice(error.message);
    else {
      setProperties(current => current.map(p => p.id === id ? { ...p, status } : p));
      setNotice("Property availability updated.");
    }
  }

  function openFollowUpModal() {
    setDraftLeadId("");
    setDraftChannel("whatsapp");
    setDraftMessage("");
    setNotice("");
    setModal("followup");
  }

  async function draftFollowUpMessage() {
    if (!supabase) return;
    const leadId = draftLeadId || leads[0]?.id;
    if (!leadId) { setNotice("Add a lead before drafting a follow-up."); return; }
    setDrafting(true); setNotice("");
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Please sign in again.");
      const response = await fetch("/api/ai/follow-up", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ leadId, channel: draftChannel }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not draft the message.");
      setDraftMessage(result.message);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not draft the message.");
    } finally {
      setDrafting(false);
    }
  }

  async function findAiMatches(leadId: string) {
    if (!supabase) return;
    setAiMatchingLeadId(leadId);
    setNotice("");
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Please sign in again.");
      const response = await fetch("/api/ai/match", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ leadId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not find AI matches.");
      setAiMatches(current => ({ ...current, [leadId]: result.matches || [] }));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not find AI matches.");
    } finally {
      setAiMatchingLeadId(null);
    }
  }

  async function addFollowUp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!supabase || !session?.user) return;
    const f = new FormData(e.currentTarget); setSaving(true); setNotice("");
    const { error } = await supabase.from("follow_ups").insert({
      owner_id: session.user.id, lead_id: String(f.get("lead")),
      due_at: new Date(String(f.get("due_at"))).toISOString(),
      channel: String(f.get("channel")), message: String(f.get("message")),
    });
    setSaving(false);
    if (error) setNotice(error.message);
    else { setModal(null); setNotice("Follow-up reminder created."); await loadWorkspace(); }
  }

  async function updateAppointmentStatus(id: string, status: string) {
    if (!supabase || !session?.user) return;
    const { error } = await supabase.from("appointments").update({ status }).eq("id", id).eq("owner_id", session.user.id);
    if (error) setNotice(error.message);
    else {
      setAppointments(current => current.map(a => a.id === id ? { ...a, status } : a));
      setNotice("Appointment status updated.");
    }
  }

  async function completeFollowUp(id: string) {
    if (!supabase) return;
    const { error } = await supabase.from("follow_ups").update({ completed_at: new Date().toISOString() }).eq("id", id).eq("owner_id", session?.user?.id || "");
    if (error) setNotice(error.message);
    else { setFollowUps(current => current.map(f => f.id === id ? { ...f, completed_at: new Date().toISOString() } : f)); setNotice("Follow-up marked complete."); }
  }

  async function addAppointment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!supabase || !session?.user) return;
    const f = new FormData(e.currentTarget); setSaving(true); setNotice("");
    const { error } = await supabase.from("appointments").insert({
      owner_id: session.user.id,
      lead_id: String(f.get("lead")),
      property_id: String(f.get("property")),
      scheduled_at: new Date(String(f.get("scheduled_at"))).toISOString(),
      notes: String(f.get("notes") || "") || null,
      status: "requested",
    });
    setSaving(false);
    if (error) setNotice(error.message);
    else { setModal(null); setNotice("Site visit scheduled successfully."); await loadWorkspace(); }
  }

  function exportLeadsCsv() {
    const columns = ["Name", "Email", "Phone", "Preferred city", "Preferred locality", "Property type", "Bedrooms", "Minimum budget INR", "Maximum budget INR", "Status", "Created at"];
    const rows = leads.map(lead => [lead.full_name, lead.email, lead.phone, lead.preferred_city, lead.preferred_locality, lead.property_type, lead.bedrooms, lead.budget_min_inr, lead.budget_max_inr, lead.status, lead.created_at]);
    const csv = [columns, ...rows].map(row => row.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "proppilot-leads.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function exportPropertiesCsv() {
    const columns = ["Title", "City", "Locality", "Property type", "Bedrooms", "Bathrooms", "Area sq ft", "Price INR", "Availability", "Description"];
    const rows = properties.map(property => [property.title, property.city, property.locality, property.property_type, property.bedrooms, property.bathrooms, property.area_sqft, property.price_inr, property.status, property.description]);
    const csv = [columns, ...rows].map(row => row.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "proppilot-properties.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  const pipelineStages = ["new", "contacted", "qualified", "visit_scheduled", "negotiation", "won", "lost"] as const;
  const pipelineSummary = pipelineStages.map(stage => ({ stage, count: leads.filter(lead => lead.status === stage).length }));
  const wonLeadCount = pipelineSummary.find(item => item.stage === "won")?.count ?? 0;
  const conversionRate = leads.length ? Math.round((wonLeadCount / leads.length) * 100) : 0;
  const wonBudget = leads.filter(lead => lead.status === "won").reduce((total, lead) => total + Number(lead.budget_max_inr || 0), 0);

  const visibleLeads = leads.filter(x => (leadStatusFilter === "all" || x.status === leadStatusFilter) && [x.full_name, x.email, x.phone, x.preferred_city].join(" ").toLowerCase().includes(search.toLowerCase()));
  const visibleProperties = properties.filter(x => (propertyStatusFilter === "all" || x.status === propertyStatusFilter) && [x.title, x.city, x.locality].join(" ").toLowerCase().includes(search.toLowerCase()));
  const [appointmentStatusFilter, setAppointmentStatusFilter] = useState("all");
  const [followUpFilter, setFollowUpFilter] = useState("all");
  const visibleAppointments = appointments.filter(a => (appointmentStatusFilter === "all" || a.status === appointmentStatusFilter) && [a.leads?.full_name, a.properties?.title, a.notes].join(" ").toLowerCase().includes(search.toLowerCase()));
  const visibleFollowUps = followUps.filter(f => {
    const overdue = !f.completed_at && new Date(f.due_at).getTime() < Date.now();
    const matchesStatus = followUpFilter === "all" || (followUpFilter === "completed" ? Boolean(f.completed_at) : followUpFilter === "overdue" ? overdue : !f.completed_at);
    const matchesSearch = [f.leads?.full_name, f.channel, f.message].join(" ").toLowerCase().includes(search.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  if (loading) return <main className="grid min-h-screen place-items-center text-sm text-slate-500">Preparing your workspace…</main>;

  if (!supabase) return <main className="grid min-h-screen place-items-center p-6"><div className="max-w-lg rounded-3xl border bg-white p-8 shadow-sm"><div className="mb-3 flex items-center gap-2 font-semibold"><Sparkles className="text-violet-600"/> PropPilot AI</div><h1 className="text-2xl font-semibold">Connect your workspace</h1><p className="mt-3 text-sm leading-6 text-slate-600">Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to your Vercel environment variables, then redeploy.</p></div></main>;

  if (!session) return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f8fb] p-5">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-xl md:grid-cols-2">
        <section className="relative hidden min-h-[560px] flex-col justify-between overflow-hidden bg-[#17243b] p-10 text-white md:flex">
          <div className="absolute -right-24 -top-20 h-80 w-80 rounded-full bg-violet-500/20 blur-3xl"/>
          <div className="relative flex items-center gap-3"><div className="rounded-xl bg-white/10 p-2"><Building2 size={22}/></div><span className="text-lg font-semibold tracking-tight">PropPilot<span className="text-violet-300"> AI</span></span></div>
          <div className="relative"><p className="mb-4 text-xs font-semibold uppercase tracking-[.25em] text-violet-300">A better way to look after every client</p><h1 className="max-w-md text-4xl font-semibold leading-tight">Give every client a clear next step.</h1><p className="mt-5 max-w-sm text-sm leading-7 text-slate-300">Keep client details, property options and follow-ups together—so nothing important slips through.</p></div>
          <p className="relative text-xs text-slate-400">Made for the people who make property decisions happen.</p>
        </section>
        <section className="p-7 sm:p-12">
          <div className="mb-10 flex items-center gap-2 font-semibold md:hidden"><Building2 className="text-violet-600"/> PropPilot AI</div>
          <p className="text-sm font-medium text-violet-600">WELCOME TO PROPILOT</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">{authMode === "signin" ? "Sign in to your workspace" : "Create your workspace"}</h2>
          <p className="mt-3 text-sm text-slate-500">Pick up where your client conversations left off.</p>
          <form onSubmit={authenticate} className="mt-8 space-y-4">
            {authMode === "signup" && <label className="block text-sm font-medium">Full name<input required value={fullName} onChange={e=>setFullName(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-violet-500" placeholder="Your name"/></label>}
            <label className="block text-sm font-medium">Email address<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-violet-500" placeholder="you@company.com"/></label>
            <label className="block text-sm font-medium">Password<input required minLength={6} type="password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-violet-500" placeholder="At least 6 characters"/></label>
            <button disabled={saving} className="w-full rounded-xl bg-violet-600 py-3.5 font-semibold text-white transition hover:bg-violet-700 disabled:opacity-60">{saving ? "Please wait…" : authMode === "signin" ? "Sign in" : "Create account"}</button>
          </form>
          {notice && <p className="mt-4 rounded-xl bg-violet-50 p-3 text-sm text-violet-800">{notice}</p>}
          <p className="mt-7 text-center text-sm text-slate-500">{authMode === "signin" ? "New to PropPilot?" : "Already have an account?"} <button onClick={()=>{setAuthMode(authMode==="signin"?"signup":"signin");setNotice("");}} className="font-semibold text-violet-700">{authMode==="signin"?"Create an account":"Sign in"}</button></p>
          <p className="mt-10 text-center text-xs text-slate-400">Your workspace is private and protected by Supabase authentication.</p>
        </section>
      </div>
    </main>
  );

  const nav: { name: Section; icon: any }[] = [
    {name:"Overview",icon:LayoutDashboard},{name:"Leads",icon:Users},{name:"Properties",icon:Building2},{name:"Matches",icon:Target},{name:"Appointments",icon:CalendarDays},{name:"Follow-ups",icon:Activity},{name:"Activity",icon:Clock}
  ];

  return (
    <main className="min-h-screen bg-[#f7f8fb] text-slate-800">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-slate-200 bg-white px-5 py-6 lg:flex">
        <div className="flex items-center gap-3 px-2"><div className="rounded-xl bg-violet-100 p-2.5 text-violet-700"><Building2 size={21}/></div><div><p className="font-bold tracking-tight">PropPilot <span className="text-violet-600">AI</span></p><p className="text-[10px] font-semibold tracking-[.18em] text-slate-400">REAL ESTATE OS</p></div></div>
        <p className="mb-3 mt-12 px-3 text-[10px] font-bold tracking-[.2em] text-slate-400">WORKSPACE</p>
        <nav className="space-y-1">{nav.map(item=><button key={item.name} onClick={()=>setSection(item.name)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition ${section===item.name?"bg-violet-50 text-violet-700":"text-slate-500 hover:bg-slate-50 hover:text-slate-900"}`}><item.icon size={18}/>{item.name}{item.name==="Leads"&&<span className="ml-auto rounded-full bg-white px-2 py-0.5 text-xs text-slate-500">{leads.length}</span>}</button>)}</nav>
        <div className="mt-auto rounded-2xl bg-[#f6f3ff] p-4"><div className="mb-2 flex items-center gap-2 text-violet-700"><Sparkles size={16}/><span className="text-xs font-bold">PROP PILOT AI</span></div><p className="text-xs leading-5 text-slate-600">Your client relationships, organised in one place.</p></div>
        <button onClick={()=>supabase.auth.signOut()} className="mt-5 flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-500 hover:bg-slate-50"><LogOut size={17}/> Sign out</button>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-10 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white/90 px-5 backdrop-blur sm:px-9">
          <div><p className="text-xs text-slate-400">Workspace / {section}</p><h1 className="mt-1 text-lg font-semibold">{section==="Overview"?"Good to see you again":section}</h1></div>
          <div className="flex items-center gap-3"><div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-400 sm:flex"><Search size={14}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search workspace…" className="w-36 bg-transparent outline-none"/></div><div className="grid h-9 w-9 place-items-center rounded-full bg-violet-100 text-xs font-bold text-violet-700">{session.user.email?.slice(0,1).toUpperCase()}</div><button onClick={()=>supabase.auth.signOut()} title="Sign out" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><LogOut size={17}/></button></div>
        </header>
        <nav aria-label="Workspace sections" className="sticky top-[76px] z-10 flex gap-1 overflow-x-auto border-b border-slate-200 bg-white px-3 py-2 lg:hidden">{nav.map(item=><button key={item.name} onClick={()=>setSection(item.name)} aria-current={section===item.name?"page":undefined} className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition ${section===item.name?"bg-violet-50 text-violet-700":"text-slate-500 hover:bg-slate-50"}`}><item.icon size={15}/>{item.name}</button>)}</nav>
        <div className="border-b border-slate-200 bg-white px-4 py-2 lg:hidden"><div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500"><Search size={14}/><input aria-label="Search workspace" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search leads and properties…" className="min-w-0 flex-1 bg-transparent outline-none"/></div></div>
        <div className="mx-auto max-w-7xl p-5 sm:p-9">
          {notice && <div className="mb-5 flex items-center justify-between rounded-xl border border-violet-100 bg-violet-50 px-4 py-3 text-sm text-violet-800">{notice}<button onClick={()=>setNotice("")}><X size={16}/></button></div>}
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm text-slate-500">Here’s a clear view of your clients, listings and what needs attention.</p><h2 className="mt-1 text-2xl font-semibold tracking-tight">{section==="Overview"?"Business overview":section+" workspace"}</h2></div><div className="flex gap-2">{(section==="Overview"||section==="Leads")&&<button onClick={()=>setModal("lead")} className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-violet-700"><Plus size={16}/> Add lead</button>}{(section==="Overview"||section==="Properties")&&<button onClick={()=>setModal("property")} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Plus size={16}/> Add property</button>}{(section==="Overview"||section==="Appointments")&&<button onClick={()=>setModal("appointment")} disabled={!leads.length||!properties.length} title={!leads.length||!properties.length?"Add a lead and a property first": "Schedule a site visit"} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"><Plus size={16}/> Schedule visit</button>}{(section==="Overview"||section==="Follow-ups")&&<button onClick={openFollowUpModal} disabled={!leads.length} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"><Plus size={16}/> Add follow-up</button>}</div></div>
          {section==="Overview" && <>
            <section className="relative mb-5 overflow-hidden rounded-[28px] border border-violet-300/15 bg-[#111a31] p-6 shadow-[0_24px_80px_rgba(3,7,18,.28)] sm:p-8">
              <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-violet-500/20 blur-3xl"/>
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 right-1/3 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl"/>
              <div className="relative flex flex-col justify-between gap-7 lg:flex-row lg:items-end">
                <div className="max-w-2xl">
                  <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/[.07] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.2em] text-emerald-200"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_12px_rgba(110,231,183,.9)]"/> Workspace live</div>
                  <p className="text-xs font-semibold uppercase tracking-[.24em] text-violet-200/75">Your real estate, in motion</p>
                  <h2 className="mt-3 max-w-xl text-3xl font-semibold leading-tight tracking-[-.035em] text-white sm:text-4xl">Turn every enquiry into a <span className="bg-gradient-to-r from-violet-200 via-sky-200 to-cyan-200 bg-clip-text text-transparent">next move.</span></h2>
                  <p className="mt-3 max-w-lg text-sm leading-6 text-slate-300">A live view of your client pipeline, property portfolio and the conversations that move deals forward.</p>
                </div>
                <div className="relative grid min-w-0 grid-cols-2 gap-2 sm:min-w-[290px]">
                  <div className="rounded-2xl border border-white/10 bg-white/[.045] p-4"><p className="text-[10px] font-semibold uppercase tracking-[.16em] text-slate-400">Active leads</p><p className="mt-2 text-2xl font-semibold tabular-nums text-white">{leads.filter(lead=>!["won","lost"].includes(lead.status)).length}</p><p className="mt-1 text-[10px] text-slate-400">In your pipeline</p></div>
                  <div className="rounded-2xl border border-white/10 bg-white/[.045] p-4"><p className="text-[10px] font-semibold uppercase tracking-[.16em] text-slate-400">Available</p><p className="mt-2 text-2xl font-semibold tabular-nums text-white">{properties.filter(property=>property.status==="available").length}</p><p className="mt-1 text-[10px] text-slate-400">Live listings</p></div>
                </div>
              </div>
              <div className="relative mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/10 pt-4 text-[11px] text-slate-400"><span className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-violet-300"/> {leads.length} total client records</span><span className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-cyan-300"/> {appointments.filter(item=>!["cancelled","completed"].includes(item.status)).length} upcoming / requested visits</span><span className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300"/> {followUps.filter(item=>!item.completed_at).length} open follow-ups</span></div>
            </section>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[{label:"Total leads",value:leads.length,sub:"People in your pipeline",icon:Users},{label:"Active listings",value:properties.filter(p=>p.status==="available").length,sub:"Properties available",icon:Building2},{label:"Appointments",value:appointments.filter(a=>!["cancelled","completed"].includes(a.status)).length,sub:"Upcoming or requested",icon:CalendarDays},{label:"Pipeline value",value:money(leads.reduce((s,l)=>s+Number(l.budget_max_inr||0),0)),sub:"Combined lead budgets",icon:Wallet}].map((c,i)=><div key={c.label} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center justify-between"><span className="text-sm text-slate-500">{c.label}</span><span className="rounded-xl bg-violet-50 p-2.5 text-violet-600"><c.icon size={18}/></span></div><p className="mt-5 text-2xl font-semibold tracking-tight">{c.value}</p><p className="mt-1 text-xs text-slate-400">{c.sub}</p></div>)}
            </div>
            <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><h3 className="font-semibold">Lead pipeline insights</h3><p className="mt-1 text-xs text-slate-400">A snapshot of lead stages across the 100 most recently loaded leads.</p></div><div className="text-right"><p className="text-2xl font-semibold text-violet-700">{conversionRate}%</p><p className="text-[11px] text-slate-400">Won lead share</p></div></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-3">{pipelineSummary.map(item=><div key={item.stage}><div className="mb-1 flex items-center justify-between text-xs"><span className="font-medium capitalize text-slate-600">{item.stage.replace("_"," ")}</span><span className="tabular-nums text-slate-500">{item.count}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-violet-500" style={{width:leads.length?String((item.count/leads.length)*100)+"%":"0%"}}/></div></div>)}</div>
                <div className="grid gap-3 sm:grid-cols-1"><div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Won lead budget total</p><p className="mt-2 text-xl font-semibold">{money(wonBudget)}</p><p className="mt-1 text-[11px] text-slate-400">Sum of maximum budgets recorded for won leads; not verified revenue.</p></div><div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Active pipeline</p><p className="mt-2 text-xl font-semibold">{leads.filter(lead=>!["won","lost"].includes(lead.status)).length}</p><p className="mt-1 text-[11px] text-slate-400">Leads not yet marked won or lost.</p></div></div>
              </div>
            </section>
            <div className="mt-7 grid gap-5 xl:grid-cols-[1.4fr_1fr]">
              <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="mb-5 flex items-center justify-between"><div><h3 className="font-semibold">Recent leads</h3><p className="mt-1 text-xs text-slate-400">Your latest client enquiries</p></div><button onClick={()=>setSection("Leads")} className="flex items-center gap-1 text-xs font-semibold text-violet-700">View all <ArrowUpRight size={14}/></button></div><LeadTable rows={visibleLeads.slice(0,5)}/></section>
              <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="mb-5"><h3 className="font-semibold">Property portfolio</h3><p className="mt-1 text-xs text-slate-400">Your recently added listings</p></div><div className="space-y-3">{visibleProperties.slice(0,5).map(p=><div key={p.id} className="flex items-center gap-3 rounded-xl bg-slate-50 p-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-white text-violet-600"><Home size={18}/></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{p.title}</p><p className="text-xs text-slate-400">{p.locality}, {p.city}</p></div><p className="text-xs font-semibold">{money(p.price_inr)}</p></div>)}{properties.length===0&&<Empty text="Your property listings will appear here."/>}</div></section>
            </div>
          </>}
          {section==="Leads"&&<section className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              {[{label:"New enquiries",value:leads.filter(l=>l.status==="new").length,detail:"Ready for first contact",tone:"from-violet-500/20 to-violet-500/0"},{label:"Active relationships",value:leads.filter(l=>["contacted","qualified","visit_scheduled","negotiation"].includes(l.status)).length,detail:"Conversations in motion",tone:"from-cyan-500/20 to-cyan-500/0"},{label:"Clients converted",value:leads.filter(l=>l.status==="won").length,detail:"Successfully closed",tone:"from-emerald-500/20 to-emerald-500/0"}].map(item=><div key={item.label} className={`relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br ${item.tone} from-[#17213a] to-[#10182b] p-5 shadow-lg shadow-slate-950/10`}><p className="text-[10px] font-semibold uppercase tracking-[.18em] text-slate-400">{item.label}</p><p className="mt-2 text-3xl font-semibold tabular-nums text-white">{item.value}</p><p className="mt-1 text-[11px] text-slate-400">{item.detail}</p></div>)}
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase tracking-[.18em] text-violet-600">Client relationships</p><h3 className="mt-1 font-semibold text-slate-900">Your lead pipeline</h3><p className="mt-1 text-xs text-slate-500">Showing {visibleLeads.length} of {leads.length} clients · keep every conversation moving</p></div><div className="flex flex-wrap items-center gap-2"><select aria-label="Filter leads by pipeline status" value={leadStatusFilter} onChange={e=>setLeadStatusFilter(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium capitalize"><option value="all">All statuses</option>{["new","contacted","qualified","visit_scheduled","negotiation","won","lost"].map(v=><option key={v} value={v}>{v.replace("_"," ")}</option>)}</select><button type="button" onClick={exportLeadsCsv} disabled={leads.length===0} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40">Export CSV</button></div></div>
              {visibleLeads.length===0?<Empty text={leads.length===0?"No leads yet. Add a lead to start your pipeline.":"No leads match the current search and status filter."}/>:<div className="grid gap-4 xl:grid-cols-2">{visibleLeads.map(l=><article key={l.id} className="group rounded-2xl border border-slate-200 bg-white p-4 transition duration-200 hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-xl hover:shadow-violet-950/5">
                <div className="flex items-start gap-3"><div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-cyan-600 text-sm font-bold text-white shadow-md shadow-violet-900/15">{l.full_name.trim().split(/\\s+/).slice(0,2).map(part=>part[0]).join("").toUpperCase()}</div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><h4 className="truncate text-sm font-semibold tracking-tight text-slate-900">{l.full_name}</h4><span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize ${l.status==="won"?"bg-emerald-50 text-emerald-700":l.status==="lost"?"bg-rose-50 text-rose-700":l.status==="negotiation"?"bg-violet-50 text-violet-700":l.status==="visit_scheduled"?"bg-sky-50 text-sky-700":l.status==="qualified"?"bg-cyan-50 text-cyan-700":l.status==="contacted"?"bg-amber-50 text-amber-700":"bg-slate-100 text-slate-600"}`}>{l.status.replace("_"," ")}</span></div><p className="mt-1 truncate text-xs text-slate-500">{[l.email,l.phone].filter(Boolean).join(" · ")||"No contact details added"}</p></div></div>
                <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3"><div><p className="text-[9px] font-semibold uppercase tracking-[.15em] text-slate-400">Preferred location</p><p className="mt-1 truncate text-xs font-medium text-slate-700">{[l.preferred_locality,l.preferred_city].filter(Boolean).join(", ")||"Not specified"}</p></div><div><p className="text-[9px] font-semibold uppercase tracking-[.15em] text-slate-400">Budget range</p><p className="mt-1 text-xs font-semibold text-slate-900">{l.budget_min_inr!=null?money(l.budget_min_inr)+" – ":""}{money(l.budget_max_inr)}</p></div><div><p className="text-[9px] font-semibold uppercase tracking-[.15em] text-slate-400">Property brief</p><p className="mt-1 truncate text-xs font-medium capitalize text-slate-700">{[l.property_type,l.bedrooms?l.bedrooms+"+ BHK":null].filter(Boolean).join(" · ")||"Flexible requirements"}</p></div><div><p className="text-[9px] font-semibold uppercase tracking-[.15em] text-slate-400">Client since</p><p className="mt-1 text-xs font-medium text-slate-700">{new Date(l.created_at).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</p></div></div>
                <div className="mt-4 flex flex-wrap items-center gap-2">{l.phone&&<a href={`tel:${l.phone}`} className="rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-semibold text-slate-600 hover:border-violet-200 hover:text-violet-700">Call client</a>}{l.email&&<a href={`mailto:${l.email}`} className="rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-semibold text-slate-600 hover:border-violet-200 hover:text-violet-700">Email</a>}<button type="button" onClick={()=>{setDraftLeadId(l.id);setDraftChannel("whatsapp");setDraftMessage("");setNotice("");setModal("followup");}} className="rounded-lg bg-violet-50 px-3 py-2 text-[11px] font-semibold text-violet-700 hover:bg-violet-100">Plan follow-up</button><button type="button" onClick={()=>void findAiMatches(l.id)} disabled={aiMatchingLeadId!==null} className="ml-auto rounded-lg bg-[#17213a] px-3 py-2 text-[11px] font-semibold text-white hover:bg-violet-700 disabled:opacity-50">{aiMatchingLeadId===l.id?"Finding…":"Find properties ↗"}</button></div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3"><p className="text-[10px] text-slate-400">Relationship stage</p><select aria-label={`Update ${l.full_name} status`} value={l.status} onChange={e=>void updateLeadStatus(l.id,e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold capitalize text-slate-700 outline-none transition focus:border-violet-400">{["new","contacted","qualified","visit_scheduled","negotiation","won","lost"].map(v=><option key={v} value={v}>{v.replace("_"," ")}</option>)}</select></div>
              </article>)}</div>}
            </div>
          </section>}{section==="Properties"&&<section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-semibold">Your listings</h3><p className="mt-1 text-xs text-slate-400">Showing {visibleProperties.length} of {properties.length} properties</p></div><div className="flex flex-wrap items-center gap-2"><select aria-label="Filter properties by availability" value={propertyStatusFilter} onChange={e=>setPropertyStatusFilter(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium capitalize"><option value="all">All statuses</option>{["available","reserved","sold","inactive"].map(status=><option key={status} value={status}>{status}</option>)}</select><button type="button" onClick={exportPropertiesCsv} disabled={properties.length===0} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40">Export CSV</button></div></div><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{visibleProperties.map((p,index)=><article key={p.id} className="group overflow-hidden rounded-[22px] border border-slate-200 bg-white p-3 transition duration-300 hover:-translate-y-1 hover:shadow-2xl">
              <div className="relative mb-4 flex h-40 items-end overflow-hidden rounded-[16px] bg-gradient-to-br from-[#27204c] via-[#172b4b] to-[#102b39] p-4">
                <div aria-hidden="true" className="absolute -right-8 -top-12 h-40 w-40 rounded-full border border-white/10 bg-white/[.04] transition duration-500 group-hover:scale-110"/>
                <div aria-hidden="true" className="absolute -bottom-16 left-1/3 h-36 w-36 rounded-full bg-cyan-400/10 blur-2xl"/>
                <div className="absolute right-4 top-4 rounded-full border border-white/15 bg-slate-950/25 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[.16em] text-slate-200">{p.property_type}</div>
                <div className="relative flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-2xl border border-white/15 bg-white/10 text-violet-100 backdrop-blur"><Building2 size={21}/></div><div><p className="text-[10px] font-semibold uppercase tracking-[.2em] text-slate-300">Property {String(index+1).padStart(2,"0")}</p><p className="mt-1 text-xs text-slate-200">{p.bedrooms} BHK residence</p></div></div>
              </div>
              <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h4 className="truncate text-base font-semibold tracking-tight">{p.title}</h4><p className="mt-1 flex items-center gap-1 text-xs text-slate-400"><MapPin size={12}/>{p.locality}, {p.city}</p></div><select aria-label={`Update availability for ${p.title}`} value={p.status} onChange={e=>void updatePropertyStatus(p.id,e.target.value as Property["status"])} className="max-w-[112px] rounded-full border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold capitalize text-slate-600">{["available","reserved","sold","inactive"].map(status=><option key={status} value={status}>{status}</option>)}</select></div>
              <div className="mt-4 flex items-end justify-between gap-2 border-t border-slate-100 pt-4"><div><p className="text-[9px] font-semibold uppercase tracking-[.16em] text-slate-400">Asking price</p><p className="mt-1 text-lg font-semibold tracking-tight text-slate-900">{money(p.price_inr)}</p></div><div className="text-right text-[10px] text-slate-400"><p>{p.bedrooms} bed · {p.bathrooms ?? 1} bath</p>{p.area_sqft ? <p className="mt-1">{p.area_sqft.toLocaleString("en-IN")} sq. ft.</p> : <p className="mt-1 capitalize">{p.property_type}</p>}</div></div>
              {p.description ? <p className="mt-3 line-clamp-2 text-xs leading-5 text-slate-400">{p.description}</p> : null}
              <button type="button" onClick={()=>openPropertyEditor(p)} className="mt-4 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-violet-300/40 hover:bg-violet-500/10">Edit listing details <ArrowUpRight size={13} className="ml-1 inline"/></button>
            </article>)}{visibleProperties.length===0&&<Empty text={properties.length===0?"Add your first property to start building your portfolio.":"No properties match the current search and availability filter."}/>}</div></section>}
          {section==="Matches"&&<section className="space-y-5">
            <div className="relative overflow-hidden rounded-[24px] border border-violet-300/15 bg-[#111a31] p-6 text-white shadow-[0_20px_60px_rgba(3,7,18,.2)]"><div aria-hidden="true" className="absolute -right-12 -top-20 h-64 w-64 rounded-full bg-violet-500/20 blur-3xl"/><div className="relative flex flex-wrap items-end justify-between gap-5"><div><p className="text-[10px] font-semibold uppercase tracking-[.22em] text-cyan-200">Property discovery</p><h3 className="mt-2 text-2xl font-semibold tracking-tight">The right home starts with the right fit.</h3><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Explore available listings against each client brief. Compare transparent rule-based fit scores with optional AI recommendations.</p></div><div className="grid grid-cols-2 gap-2"><div className="rounded-xl border border-white/10 bg-white/[.05] px-4 py-3"><p className="text-[10px] uppercase tracking-wider text-slate-400">Client briefs</p><p className="mt-1 text-xl font-semibold">{leads.length}</p></div><div className="rounded-xl border border-white/10 bg-white/[.05] px-4 py-3"><p className="text-[10px] uppercase tracking-wider text-slate-400">Available homes</p><p className="mt-1 text-xl font-semibold">{properties.filter(p=>p.status==="available").length}</p></div></div></div></div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-5"><p className="text-[10px] font-semibold uppercase tracking-[.18em] text-violet-600">Personalised shortlist</p><h3 className="mt-1 font-semibold text-slate-900">Recommendations by client</h3><p className="mt-1 text-xs text-slate-500">AI-assisted explanations are suggestions, not guarantees. Fit scores reflect the saved preferences that could be compared.</p></div>
            {leads.length===0||properties.filter(p=>p.status==="available").length===0?<Empty text="Add at least one lead and one available property to see matches."/>:<div className="space-y-5">{leads.map(lead=>{
              const ranked=properties.filter(p=>p.status==="available").map(property=>({property,score:propertyMatchScore(lead,property)})).sort((a,b)=>b.score-a.score).slice(0,3);
              const recommendations=aiMatches[lead.id] || [];
              const criteria=[lead.preferred_city,lead.preferred_locality,lead.property_type,lead.bedrooms?lead.bedrooms+"+ BHK":null].filter(Boolean);
              return <article key={lead.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-violet-200 hover:shadow-lg"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/80 p-4"><div className="min-w-0"><p className="text-sm font-semibold text-slate-900">{lead.full_name}</p><p className="mt-1 text-xs text-slate-500">{criteria.join(" · ")||"No detailed preferences saved"}{lead.budget_max_inr!=null?" · Up to "+money(lead.budget_max_inr):""}</p></div><button type="button" onClick={()=>void findAiMatches(lead.id)} disabled={aiMatchingLeadId!==null} className="rounded-xl bg-violet-600 px-3 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-violet-700 disabled:opacity-50">{aiMatchingLeadId===lead.id?"Finding matches…":"✦ Refresh AI shortlist"}</button></div>
                {recommendations.length>0?<div className="border-b border-violet-100 bg-violet-50/40 p-4"><p className="mb-3 text-[10px] font-semibold uppercase tracking-[.16em] text-violet-700">AI recommendations</p><div className="grid gap-3 md:grid-cols-2">{recommendations.map(match=>{const property=properties.find(p=>p.id===match.propertyId);if(!property||property.status!=="available")return null;return <div key={match.propertyId} className="rounded-xl border border-violet-100 bg-white p-3"><div className="flex items-start justify-between gap-3"><p className="text-sm font-semibold text-slate-900">{property.title}</p><p className="shrink-0 text-xs font-bold text-violet-700">{money(property.price_inr)}</p></div><p className="mt-1 text-xs text-slate-500">{property.locality}, {property.city} · {property.bedrooms} BHK · {property.property_type}</p><p className="mt-2 text-xs leading-5 text-slate-600">{match.reason}</p><button type="button" onClick={()=>{setDraftLeadId(lead.id);setDraftPropertyId(property.id);setNotice("");setModal("appointment");}} disabled={!properties.length} className="mt-3 rounded-lg border border-violet-200 px-3 py-2 text-[11px] font-semibold text-violet-700 hover:bg-violet-50">Arrange a viewing</button></div>})}</div></div>:null}
                <div className="p-4"><div className="mb-3 flex items-center justify-between gap-3"><p className="text-[10px] font-semibold uppercase tracking-[.16em] text-slate-500">Best available fit · rule-based</p><span className="text-[10px] text-slate-400">Top {ranked.length} listings</span></div>{ranked.length===0?<p className="text-xs text-slate-400">No available listings to compare.</p>:<div className="grid gap-3 md:grid-cols-3">{ranked.map(({property,score})=><div key={property.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3"><div className="flex items-start justify-between gap-2"><p className="text-sm font-semibold text-slate-900">{property.title}</p><span className="rounded-lg bg-violet-100 px-2 py-1 text-[11px] font-bold text-violet-700">{score}%</span></div><p className="mt-2 text-xs text-slate-500">{property.locality}, {property.city}</p><p className="mt-1 text-xs font-semibold text-slate-800">{money(property.price_inr)} · {property.bedrooms} BHK</p><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400" style={{width:`${score}%`}}/></div><p className="mt-2 text-[10px] text-slate-400">{property.property_type}</p></div>)}</div>}</div>
              </article>
            })}</div>}
            </div>
          </section>}{section==="Appointments"&&<section className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">{[{label:"Upcoming visits",value:appointments.filter(a=>new Date(a.scheduled_at).getTime()>=Date.now()&&!["completed","cancelled","no_show"].includes(a.status)).length,detail:"Scheduled with clients"},{label:"Awaiting confirmation",value:appointments.filter(a=>a.status==="requested").length,detail:"Needs coordination"},{label:"Completed visits",value:appointments.filter(a=>a.status==="completed").length,detail:"Client viewings done"}].map(item=><div key={item.label} className="rounded-2xl border border-white/10 bg-[#151d35] p-4"><p className="text-[10px] font-semibold uppercase tracking-[.16em] text-slate-400">{item.label}</p><p className="mt-2 text-2xl font-semibold text-white">{item.value}</p><p className="mt-1 text-[11px] text-slate-400">{item.detail}</p></div>)}</div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase tracking-[.18em] text-violet-600">Client experience</p><h3 className="mt-1 font-semibold text-slate-900">Appointments & site visits</h3><p className="mt-1 text-xs text-slate-500">Showing {visibleAppointments.length} of {appointments.length} visits · keep every viewing connected to its client.</p></div><div className="flex flex-wrap items-center gap-2"><select aria-label="Filter appointments by status" value={appointmentStatusFilter} onChange={e=>setAppointmentStatusFilter(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium capitalize"><option value="all">All statuses</option>{["requested","confirmed","completed","cancelled","no_show"].map(v=><option key={v} value={v}>{v.replace("_"," ")}</option>)}</select><button type="button" onClick={()=>{setDraftLeadId("");setDraftPropertyId("");setNotice("");setModal("appointment");}} disabled={!leads.length||!properties.length} className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40">+ Schedule visit</button></div></div>
              {visibleAppointments.length===0?<Empty text={appointments.length===0?"No appointments yet. Schedule a visit once a lead is ready.":"No appointments match the current search and status filter."}/>:<div className="grid gap-3 xl:grid-cols-2">{visibleAppointments.map(a=>{const visitDate=new Date(a.scheduled_at);const statusTone=a.status==="completed"?"bg-emerald-50 text-emerald-700":a.status==="cancelled"||a.status==="no_show"?"bg-rose-50 text-rose-700":a.status==="confirmed"?"bg-cyan-50 text-cyan-700":"bg-amber-50 text-amber-700";return <article key={a.id} className="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-violet-200 hover:shadow-lg"><div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase tracking-[.16em] text-violet-600">{visitDate.toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short"})}</p><p className="mt-1 text-lg font-semibold text-slate-900">{visitDate.toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"})}</p></div><span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize ${statusTone}`}>{a.status.replace("_"," ")}</span></div><div className="mt-4 rounded-xl bg-slate-50 p-3"><p className="text-sm font-semibold text-slate-900">{a.leads?.full_name||"Lead"}</p><p className="mt-1 text-xs text-slate-600">{a.properties?.title||"Property"}</p><p className="mt-1 text-xs text-slate-400">{a.notes||"No visit notes added"}</p></div><div className="mt-3 flex flex-wrap items-center justify-between gap-2"><select aria-label={`Update appointment for ${a.leads?.full_name||"lead"}`} value={a.status} onChange={e=>void updateAppointmentStatus(a.id,e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium capitalize"><option value="requested">Requested</option><option value="confirmed">Confirmed</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option><option value="no_show">No show</option></select><button type="button" onClick={()=>{setDraftLeadId(a.lead_id);setDraftChannel("whatsapp");setDraftMessage("");setNotice("");setModal("followup");}} className="rounded-lg border border-violet-200 px-3 py-2 text-xs font-semibold text-violet-700 hover:bg-violet-50">Plan client follow-up</button></div></article>})}</div>}
            </div>
          </section>}
          {section==="Activity"&&<section className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-5"><h3 className="font-semibold">Lead activity timeline</h3><p className="mt-1 text-xs text-slate-500">A chronological record of lead creation, pipeline changes, site visits and follow-ups.</p></div>
            {leadActivity.length===0?<Empty text="No activity yet. New leads, status changes, appointments and follow-ups will appear here automatically."/>:<div className="relative space-y-0">{leadActivity.map((event,index)=><div key={event.id} className="relative flex gap-3 pb-5 last:pb-0"><div className="flex w-5 shrink-0 flex-col items-center"><span className="mt-1.5 h-2.5 w-2.5 rounded-full bg-violet-500 ring-4 ring-violet-50"/>{index!==leadActivity.length-1&&<span className="mt-1 w-px flex-1 bg-slate-200"/>}</div><div className="min-w-0 flex-1 rounded-xl border border-slate-100 bg-slate-50/70 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold">{event.title}</p><time className="text-[11px] text-slate-400">{new Date(event.created_at).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"})}</time></div><p className="mt-1 text-xs font-medium text-violet-700">{event.leads?.full_name||"Lead"}</p>{event.details?<p className="mt-1 text-xs leading-5 text-slate-500">{event.details}</p>:null}</div></div>)}</div>}
          </section>}
          {section==="Follow-ups"&&<section className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">{[{label:"Due soon / open",value:followUps.filter(f=>!f.completed_at&&new Date(f.due_at).getTime()>=Date.now()).length,detail:"Upcoming client touchpoints"},{label:"Overdue",value:followUps.filter(f=>!f.completed_at&&new Date(f.due_at).getTime()<Date.now()).length,detail:"Needs your attention"},{label:"Completed",value:followUps.filter(f=>Boolean(f.completed_at)).length,detail:"Conversations followed through"}].map(item=><div key={item.label} className="rounded-2xl border border-white/10 bg-[#151d35] p-4"><p className="text-[10px] font-semibold uppercase tracking-[.16em] text-slate-400">{item.label}</p><p className="mt-2 text-2xl font-semibold text-white">{item.value}</p><p className="mt-1 text-[11px] text-slate-400">{item.detail}</p></div>)}</div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase tracking-[.18em] text-violet-600">Relationship continuity</p><h3 className="mt-1 font-semibold text-slate-900">Follow-up reminders</h3><p className="mt-1 text-xs text-slate-500">Showing {visibleFollowUps.length} of {followUps.length} reminders · turn every viewing into a thoughtful next step.</p></div><div className="flex flex-wrap items-center gap-2"><select aria-label="Filter follow-ups" value={followUpFilter} onChange={e=>setFollowUpFilter(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium"><option value="all">All reminders</option><option value="open">Open</option><option value="overdue">Overdue</option><option value="completed">Completed</option></select><button type="button" onClick={openFollowUpModal} disabled={!leads.length} className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40">+ New follow-up</button></div></div>
              {visibleFollowUps.length===0?<Empty text={followUps.length===0?"No reminders yet. Add a follow-up to keep every client conversation moving.":"No reminders match the current search and status filter."}/>:<div className="grid gap-3 xl:grid-cols-2">{visibleFollowUps.map(f=>{const overdue=!f.completed_at&&new Date(f.due_at).getTime()<Date.now();return <article key={f.id} className="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-violet-200 hover:shadow-lg"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-sm font-semibold text-slate-900">{f.leads?.full_name||"Lead"}</p><p className="mt-1 text-[10px] font-semibold uppercase tracking-[.14em] text-violet-600">{String(f.channel).replace("_"," ")}</p></div>{f.completed_at?<span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-semibold text-emerald-700">Completed</span>:overdue?<span className="rounded-full bg-rose-50 px-3 py-1 text-[10px] font-semibold text-rose-700">Overdue</span>:<span className="rounded-full bg-sky-50 px-3 py-1 text-[10px] font-semibold text-sky-700">Open</span>}</div><p className="mt-3 whitespace-pre-wrap text-xs leading-5 text-slate-600">{f.message}</p><p className="mt-3 text-[11px] text-slate-400">Due {new Date(f.due_at).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"})}</p><div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">{!f.completed_at&&<><button type="button" onClick={()=>{setDraftLeadId(f.lead_id);setDraftChannel(f.channel);setDraftMessage("");setNotice("");setModal("followup");}} className="rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-semibold text-slate-600 hover:border-violet-200">Create another follow-up</button><button type="button" onClick={()=>{setDraftLeadId(f.lead_id);setDraftPropertyId("");setNotice("");setModal("appointment");}} disabled={!properties.length} className="rounded-lg border border-violet-200 px-3 py-2 text-[11px] font-semibold text-violet-700 hover:bg-violet-50 disabled:opacity-40">Schedule a viewing</button><button type="button" onClick={()=>void completeFollowUp(f.id)} className="ml-auto rounded-lg bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100">Mark complete</button></>}</div></article>})}</div>}
            </div>
          </section>}
          <footer className="mt-9 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400"><span>© 2026 PropPilot AI · Built for India's real estate teams</span><span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-500"/> Workspace connected</span></footer>
        </div>
      </div>

      {modal && <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/40 p-4"><form onSubmit={modal==="lead"?addLead:modal==="property"?addProperty:modal==="appointment"?addAppointment:addFollowUp} className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"><div className="mb-5 flex items-center justify-between"><div><h3 className="text-lg font-semibold">{modal==="appointment"?"Schedule a site visit":modal==="followup"?"Create a follow-up":modal==="property"&&editingProperty?"Edit property listing":`Add ${modal==="lead"?"a lead":"a property"}`}</h3><p className="mt-1 text-xs text-slate-500">Details are saved to your private workspace.</p></div><button type="button" onClick={()=>{setModal(null);setEditingProperty(null);}} className="rounded-lg p-2 hover:bg-slate-100"><X size={18}/></button></div>{modal==="followup"?<div className="space-y-4"><label className="block text-sm font-medium">Lead<select name="lead" required value={draftLeadId || leads[0]?.id || ""} onChange={e=>setDraftLeadId(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm">{leads.map(l=><option key={l.id} value={l.id}>{l.full_name}</option>)}</select></label><Field label="Due date and time" name="due_at" type="datetime-local" required/><label className="block text-sm font-medium">Channel<select name="channel" value={draftChannel} onChange={e=>setDraftChannel(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm"><option value="whatsapp">WhatsApp</option><option value="phone">Phone call</option><option value="email">Email</option><option value="in_person">In person</option></select></label><div><div className="mb-2 flex flex-wrap items-center justify-between gap-2"><label className="text-sm font-medium" htmlFor="followup-message">Reminder / message</label><button type="button" onClick={()=>void draftFollowUpMessage()} disabled={drafting} className="rounded-lg bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700 disabled:opacity-50">{drafting?"Drafting…":"✦ Draft with AI"}</button></div><textarea id="followup-message" name="message" required rows={4} value={draftMessage} onChange={e=>setDraftMessage(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" placeholder="Write a reminder or draft a message with AI."/><p className="mt-1 text-[11px] text-slate-400">AI drafting sends only saved property preferences—not the lead’s name, email, or phone—to the model provider.</p></div></div>:modal==="lead"?<div className="grid gap-4 sm:grid-cols-2"><Field label="Full name" name="name" required/><Field label="Email" name="email" type="email"/><Field label="Phone" name="phone"/><Field label="Preferred city" name="city"/><Field label="Preferred locality" name="locality"/><label className="text-sm font-medium">Property type<select name="property_type" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm"><option value="">Any type</option><option value="apartment">Apartment</option><option value="villa">Villa</option><option value="plot">Plot</option><option value="commercial">Commercial</option></select></label><Field label="Minimum bedrooms" name="bedrooms" type="number"/><Field label="Minimum budget (₹)" name="budget_min" type="number"/><Field label="Maximum budget (₹)" name="budget_max" type="number"/></div>:modal==="property"?<div className="grid gap-4 sm:grid-cols-2"><div className="sm:col-span-2"><Field label="Property title" name="title" required defaultValue={editingProperty?.title ?? ""}/></div><Field label="City" name="city" required defaultValue={editingProperty?.city ?? ""}/><Field label="Locality" name="locality" required defaultValue={editingProperty?.locality ?? ""}/><label className="text-sm font-medium">Property type<select name="type" defaultValue={editingProperty?.property_type ?? "apartment"} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm"><option value="apartment">Apartment</option><option value="villa">Villa</option><option value="plot">Plot</option><option value="commercial">Commercial</option></select></label><Field label="Bedrooms" name="bedrooms" type="number" required defaultValue={editingProperty?.bedrooms ?? 1}/><Field label="Bathrooms" name="bathrooms" type="number" defaultValue={editingProperty?.bathrooms ?? 1}/><Field label="Area (sq. ft.)" name="area_sqft" type="number" defaultValue={editingProperty?.area_sqft ?? ""}/><Field label="Price (₹)" name="price" type="number" required defaultValue={editingProperty?.price_inr ?? ""}/><div className="sm:col-span-2"><label className="block text-sm font-medium">Property description<textarea name="description" rows={3} maxLength={1200} defaultValue={editingProperty?.description ?? ""} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" placeholder="Describe the property, key features and condition."/></label></div></div>:<div className="space-y-4"><label className="block text-sm font-medium">Lead<select name="lead" required defaultValue={draftLeadId || leads[0]?.id || ""} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm">{leads.map(l=><option key={l.id} value={l.id}>{l.full_name}</option>)}</select></label><label className="block text-sm font-medium">Property<select name="property" required defaultValue={draftPropertyId || properties[0]?.id || ""} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm">{properties.map(p=><option key={p.id} value={p.id}>{p.title} — {p.city}</option>)}</select></label><Field label="Date and time" name="scheduled_at" type="datetime-local" required/><label className="block text-sm font-medium">Visit notes<textarea name="notes" rows={3} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" placeholder="Meeting point, client requirements…"/></label></div>}<div className="mt-6 flex justify-end gap-2"><button type="button" onClick={()=>{setModal(null);setEditingProperty(null);}} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm">Cancel</button><button disabled={saving} className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{saving?"Saving…":modal==="appointment"?"Schedule visit":modal==="followup"?"Create reminder":modal==="property"&&editingProperty?"Save changes":"Save"}</button></div></form></div>}
    </main>
  );
}

function propertyMatchScore(lead: Lead, property: Property) {
  const checks: boolean[] = [];
  if (lead.preferred_city?.trim()) checks.push(lead.preferred_city.trim().toLowerCase() === property.city.trim().toLowerCase());
  if (lead.preferred_locality?.trim()) checks.push(lead.preferred_locality.trim().toLowerCase() === property.locality.trim().toLowerCase());
  if (lead.property_type?.trim()) checks.push(lead.property_type.trim().toLowerCase() === property.property_type.trim().toLowerCase());
  if (lead.bedrooms != null) checks.push(property.bedrooms >= lead.bedrooms);
  if (lead.budget_max_inr != null) checks.push(property.price_inr <= lead.budget_max_inr);
  if (lead.budget_min_inr != null) checks.push(property.price_inr >= lead.budget_min_inr);
  return checks.length ? Math.round(checks.filter(Boolean).length / checks.length * 100) : 0;
}

function Field({label,name,type="text",required=false,defaultValue}:{label:string;name:string;type?:string;required?:boolean;defaultValue?:string|number}) {
  return <label className="block text-sm font-medium">{label}<input name={name} type={type} required={required} defaultValue={defaultValue} min={type==="number"?0:undefined} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-violet-500"/></label>;
}
function Empty({text}:{text:string}) { return <div className="rounded-xl border border-dashed border-slate-200 px-5 py-10 text-center text-sm text-slate-400">{text}</div>; }
function LeadTable({rows}:{rows:Lead[]}) {
  if (!rows.length) return <Empty text="No leads yet. Add a lead to start your pipeline."/>;
  return <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-[11px] uppercase tracking-wide text-slate-400"><tr><th className="pb-3 font-semibold">Lead</th><th className="pb-3 font-semibold">Location</th><th className="pb-3 font-semibold">Budget</th><th className="pb-3 font-semibold">Status</th></tr></thead><tbody className="divide-y divide-slate-100">{rows.map(l=><tr key={l.id}><td className="py-3 pr-3"><p className="font-semibold text-slate-700">{l.full_name}</p><p className="mt-0.5 text-xs text-slate-400">{l.email||l.phone||"No contact details"}</p></td><td className="py-3 pr-3 text-xs text-slate-500">{l.preferred_city||"—"}</td><td className="py-3 pr-3 text-xs text-slate-600">{money(l.budget_max_inr)}</td><td className="py-3"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold capitalize text-slate-600">{l.status.replace("_"," ")}</span></td></tr>)}</tbody></table></div>;
}
