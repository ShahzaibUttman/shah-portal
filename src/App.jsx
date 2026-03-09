import { useState, useMemo, useCallback } from "react";

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getMondayOf(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d.toISOString().slice(0, 10);
}
function getMondayOfOffset(offset = 0) {
  const now = new Date();
  const day = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - (day === 0 ? 6 : day - 1) + offset * 7);
  monday.setHours(0, 0, 0, 0);
  return monday;
}
function getWeekKey(offset = 0) { return getMondayOfOffset(offset).toISOString().slice(0, 10); }
function getWeekLabel(mondayKey) {
  const monday = new Date(mondayKey + "T00:00:00");
  const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6);
  const fmt = (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `${fmt(monday)} – ${fmt(sunday)}`;
}
function weeksBack(n) { return Array.from({ length: n }, (_, i) => -(n - 1 - i)); }
let _sid = 2000;
function sid() { return ++_sid; }

// ─── Constants ────────────────────────────────────────────────────────────────
const CLIENTS = [
  { id: "evergreen",  name: "Evergreen Companies",       short: "Evergreen",  type: "New",     status: "Upcoming", cap: 4,    dealId: "D242872" },
  { id: "rizer",      name: "Rizer",                     short: "Rizer",      type: "Repeat",  status: "Upcoming", cap: 4,    dealId: "D242774" },
  { id: "concentric", name: "Concentric",                short: "Concentric", type: "Renewal", status: "Active",   cap: 7.5,  dealId: "D242374" },
  { id: "lawnvalue",  name: "LawnValue",                 short: "LawnValue",  type: "Repeat",  status: "Active",   cap: 3.75, dealId: "D242666" },
  { id: "kleinhersh", name: "Klein Hersh International", short: "Klein Hersh",type: "Repeat",  status: "Active",   cap: 2.5,  dealId: "D242374" },
  { id: "avg",        name: "Aligned Vision Group",      short: "AVG",        type: "New",     status: "Active",   cap: 6,    dealId: "D242507" },
  { id: "reynolds",   name: "Reynolds & Moore",          short: "Reynolds",   type: "Repeat",  status: "Active",   cap: 6,    dealId: "D242695" },
];

const STATUS_OPTIONS = ["To Do", "In Progress", "Done"];
const STATUS_META = {
  "To Do":       { bg: "#1e2a3a", text: "#7eb8f7", dot: "#4a90d9" },
  "In Progress": { bg: "#2a1e3a", text: "#c17ef7", dot: "#9b4fd4" },
  "Done":        { bg: "#1a2e25", text: "#5dd897", dot: "#2ecc71" },
};
const TYPE_COLORS = { New: "#4ade80", Repeat: "#60a5fa", Renewal: "#f59e0b" };
const ACCENT = "#e8ff47";

// ─── Seed tasks from screenshots + SOW docs ───────────────────────────────────
const SEED = [
  // ── Klein Hersh (from Development board screenshot) ──
  { clientId:"kleinhersh", title:"Weekly Report",                                        hours:0.5, status:"In Progress", notes:"Development board" },
  { clientId:"kleinhersh", title:"Board Functionality Ideation",                         hours:1,   status:"In Progress", notes:"Development board" },
  { clientId:"kleinhersh", title:"New Setup for Accounting Boards",                      hours:1.5, status:"In Progress", notes:"2 subitems below" },
  { clientId:"kleinhersh", title:"Reorganize + name boards with Current/Past architecture", hours:0.5, status:"To Do",   notes:"Subitem — Accounting Boards" },
  { clientId:"kleinhersh", title:"Merge Placements board together",                      hours:0.5, status:"To Do",       notes:"Subitem — Accounting Boards" },
  { clientId:"kleinhersh", title:"Invoice Date Update (Tracking) > Invoice 26 Date Update", hours:1, status:"In Progress", notes:"Invoice tracking automation" },
  { clientId:"kleinhersh", title:"Invoice Tracking <> Invoice 26 (2 Way Sync)",          hours:1,   status:"In Progress", notes:"2-way sync build" },
  { clientId:"kleinhersh", title:"Workspaces",                                            hours:0.5, status:"In Progress", notes:"" },
  { clientId:"kleinhersh", title:"Cashin Tracker 2026 board not working",                hours:1,   status:"In Progress", notes:"Bug fix" },

  // ── Concentric (Inbox + In Development + In Testing screenshots) ──
  { clientId:"concentric", title:"Embedded Team Weekly Updates Make.com workflows",      hours:1,   status:"In Progress", notes:"Inbox" },
  { clientId:"concentric", title:"Department Invoicing Boards & Finance Invoice Board — auto-connecting contracts not consistent", hours:2, status:"In Progress", notes:"Inbox" },
  { clientId:"concentric", title:"Finance Invoice Board — restructure left-hand item column: Job Cost Code first", hours:1, status:"To Do", notes:"Inbox" },
  { clientId:"concentric", title:"Contract Renewal to wrong group",                       hours:0.5, status:"To Do",       notes:"Inbox" },
  { clientId:"concentric", title:"Performance Eval Boards — mid-year review creation issue (2026 setup)", hours:2, status:"In Progress", notes:"In Development" },
  { clientId:"concentric", title:"Finance Invoicing Board — clean up erroneous line items (delete/archive)", hours:1, status:"In Progress", notes:"In Development" },
  { clientId:"concentric", title:"SECOPS: Domestic vs International",                    hours:1.5, status:"In Progress", notes:"In Development — 1 subitem" },
  { clientId:"concentric", title:"Moving Invoicer (Primary/Alternate) workflows — Contracts Repository to Invoicing", hours:1, status:"In Progress", notes:"In Development" },
  { clientId:"concentric", title:"SF to Monday: Mapping Adjustment",                     hours:1,   status:"In Progress", notes:"In Development" },
  { clientId:"concentric", title:"Map Cadence, Primary and Secondary Invoicer on Renewal and Amendments API", hours:1.5, status:"In Progress", notes:"In Development" },
  { clientId:"concentric", title:"SecOps Tracker — populate SecOps Ready to Invoice Dates on SecOps Invoice board", hours:1, status:"In Progress", notes:"In Testing" },
  { clientId:"concentric", title:"Add GL Month column to Finance Invoicing and all Department Invoicing boards", hours:0.5, status:"In Progress", notes:"In Testing" },
  { clientId:"concentric", title:"Invoice Number & Send Date — roll back from Invoice Review/Approval Workflow to Finance Invoicing → Dept boards", hours:1.5, status:"In Progress", notes:"In Testing" },
  { clientId:"concentric", title:"People Ops Onboarding — Update Org Chart task should only trigger for Business Unit = Corporate", hours:1, status:"In Progress", notes:"In Testing" },
  { clientId:"concentric", title:"Contract Records not auto-connecting to organization name (concentric-inc.monday.com board)", hours:1, status:"In Progress", notes:"In Testing" },

  // ── Evergreen (from SOW doc 1) ──
  { clientId:"evergreen", title:"Project Kickoff — SOW review, shared project board, client intro", hours:4,   status:"To Do", notes:"Week 1 — 4h" },
  { clientId:"evergreen", title:"Pipeline Board Architecture & Configuration (origination → PTO, stage groups, automations)", hours:6, status:"To Do", notes:"Weeks 2–11 build" },
  { clientId:"evergreen", title:"Active Pricing & Financial Viability Engine (Fund T7 + ROI pricing logic in monday/Make)", hours:8, status:"To Do", notes:"Weeks 2–11 build" },
  { clientId:"evergreen", title:"ATI & PTO Tranche Management Board + DocuGen integration",         hours:8,   status:"To Do", notes:"Weeks 2–11 build" },
  { clientId:"evergreen", title:"Commission Tracking & Milestone Payouts Board (Pre-M1, M1, M2 + true-up logic)", hours:6, status:"To Do", notes:"Weeks 2–11 build" },
  { clientId:"evergreen", title:"Post-PTO Compliance & Registration Tracking board (DC-PSC, GATTS, UCC, EnSights, SREC)", hours:4, status:"To Do", notes:"Weeks 2–11 build" },
  { clientId:"evergreen", title:"Management Dashboard & Executive Reporting (replace 13-tab Excel workbook)", hours:6, status:"To Do", notes:"Weeks 2–11 build" },
  { clientId:"evergreen", title:"Asset Management & O&M Foundation board",                          hours:2,   status:"To Do", notes:"Weeks 2–11 build" },
  { clientId:"evergreen", title:"Standard Documentation (Admin + Internal API + User Docs)",         hours:6,   status:"To Do", notes:"Weeks 12–13" },
  { clientId:"evergreen", title:"System Testing & Go-Live Delivery",                                 hours:8,   status:"To Do", notes:"Weeks 13–15" },

  // ── Rizer (from SOW doc 3) ──
  { clientId:"rizer", title:"Project Kickoff — SOW review, shared board, client intro + access",    hours:4,   status:"To Do", notes:"Week 1 — 4h" },
  { clientId:"rizer", title:"System Assessment & Diagnostics — audit automations, Make.com, duplication root cause", hours:2, status:"To Do", notes:"Weeks 2–7" },
  { clientId:"rizer", title:"Procurement Intake Normalization — WorkForm Subitems redesign, UTM-prefilled office params", hours:4, status:"To Do", notes:"Weeks 2–7" },
  { clientId:"rizer", title:"Automation & Make.com Stabilization — single deduction logic, refactor to native Workflows", hours:4, status:"To Do", notes:"Weeks 2–7" },
  { clientId:"rizer", title:"Inventory Architecture Consolidation — single board with office classification + reorder alerts", hours:4, status:"To Do", notes:"Weeks 2–7" },
  { clientId:"rizer", title:"Returns Workflow Development — reverse shipments, restore inventory, accounting integration", hours:4, status:"To Do", notes:"Weeks 2–7" },
  { clientId:"rizer", title:"Reporting & Dashboard Remediation — fix duplicates in Construction + Maintenance report boards", hours:2, status:"To Do", notes:"Weeks 2–7" },
  { clientId:"rizer", title:"Client Enablement — weekly education sessions (system logic, automation, maintenance)", hours:2, status:"To Do", notes:"Weeks 2–7" },
  { clientId:"rizer", title:"Standard Documentation (Admin + User Docs)",                           hours:4,   status:"To Do", notes:"Weeks 7–8" },
  { clientId:"rizer", title:"System Testing & Go-Live Delivery",                                    hours:4,   status:"To Do", notes:"Weeks 8–9" },
];

// ─── Components ───────────────────────────────────────────────────────────────
function Pill({ label, color }) {
  return <span style={{ display:"inline-block", padding:"2px 7px", borderRadius:20, fontSize:10, fontWeight:600, letterSpacing:"0.05em", background:color+"22", color }}>{label}</span>;
}
function Bar({ pct, color, h=4 }) {
  return (
    <div style={{ height:h, background:"#1c2128", borderRadius:4, overflow:"hidden" }}>
      <div style={{ height:"100%", width:`${Math.min(pct,100)}%`, background:color, borderRadius:4, transition:"width .4s cubic-bezier(.4,0,.2,1)" }} />
    </div>
  );
}
function StatCard({ label, value, sub, accent }) {
  return (
    <div style={{ background:"#161b22", border:"1px solid #21262d", borderRadius:10, padding:"14px 18px" }}>
      <div style={{ fontSize:10, color:"#8b949e", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:6 }}>{label}</div>
      <div style={{ fontSize:26, fontFamily:"'Syne',sans-serif", fontWeight:800, color:accent||"#e6edf3", lineHeight:1 }}>{value}</div>
      {sub&&<div style={{ fontSize:10, color:"#8b949e", marginTop:4 }}>{sub}</div>}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function ClientPortal() {
  const [tasks, setTasks] = useState(() =>
    SEED.map((t) => ({ ...t, id: sid(), date: "", weekKey: "" }))
  );
  const [notes, setNotes] = useState({});
  const [weekUpdates, setWeekUpdates] = useState({});
  const [weekOffset, setWeekOffset] = useState(0);
  const [view, setView] = useState("glance");
  const [selectedClient, setSelectedClient] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ clientId:"", title:"", hours:"", status:"To Do", notes:"", date:"" });
  const [editId, setEditId] = useState(null);
  const [showTranscript, setShowTranscript] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [transcriptClient, setTranscriptClient] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState([]);
  const [showAiReview, setShowAiReview] = useState(false);
  const [selectedSugg, setSelectedSugg] = useState([]);
  const [aiDefaultDate, setAiDefaultDate] = useState("");

  const curWeekKey = getWeekKey(weekOffset);
  const weekLabel = getWeekLabel(curWeekKey);
  const weekTasks = useMemo(() => tasks.filter((t) => t.weekKey === curWeekKey), [tasks, curWeekKey]);
  const unscheduledTasks = useMemo(() => tasks.filter((t) => !t.date), [tasks]);

  const clientHours = useMemo(() => {
    const m = {}; CLIENTS.forEach((c) => (m[c.id] = 0));
    weekTasks.forEach((t) => (m[t.clientId] = (m[t.clientId]||0) + parseFloat(t.hours||0)));
    return m;
  }, [weekTasks]);

  const totalCap = CLIENTS.reduce((a, c) => a + c.cap, 0);
  const totalLogged = weekTasks.reduce((a, t) => a + t.hours, 0);
  const overClients = CLIENTS.filter((c) => clientHours[c.id] > c.cap);

  function dateToWeekKey(d) { return d ? getMondayOf(d) : ""; }

  const openAdd = (cid="") => { setEditId(null); setForm({ clientId:cid, title:"", hours:"", status:"To Do", notes:"", date:"" }); setShowModal(true); };
  const openEdit = (task) => { setEditId(task.id); setForm({ clientId:task.clientId, title:task.title, hours:task.hours, status:task.status, notes:task.notes, date:task.date||"" }); setShowModal(true); };
  const saveTask = () => {
    if (!form.clientId || !form.title) return;
    const wk = dateToWeekKey(form.date);
    if (editId) {
      setTasks((p) => p.map((t) => t.id===editId ? {...t,...form, hours:parseFloat(form.hours)||0, weekKey:wk} : t));
    } else {
      setTasks((p) => [...p, { id:Date.now(), ...form, hours:parseFloat(form.hours)||0, weekKey:wk }]);
    }
    setShowModal(false);
  };
  const deleteTask = (id) => setTasks((p) => p.filter((t) => t.id!==id));
  const updateStatus = (id, status) => setTasks((p) => p.map((t) => t.id===id ? {...t,status} : t));
  const updateDate = (id, date) => { const wk = dateToWeekKey(date); setTasks((p) => p.map((t) => t.id===id ? {...t,date,weekKey:wk} : t)); };
  const clientTasksFor = (cid, wk=curWeekKey) => tasks.filter((t) => t.clientId===cid && t.weekKey===wk);
  const getNote = (cid) => (notes[curWeekKey]||{})[cid]||"";
  const setNote = (cid, val) => setNotes((p) => ({...p,[curWeekKey]:{...(p[curWeekKey]||{}),[cid]:val}}));
  const getWeekUpdate = () => weekUpdates[curWeekKey]||"";
  const setWeekUpdate = (val) => setWeekUpdates((p) => ({...p,[curWeekKey]:val}));

  const handleTranscriptSubmit = useCallback(async () => {
    if (!transcript.trim() || !transcriptClient) return;
    setAiLoading(true);
    const client = CLIENTS.find((c) => c.id===transcriptClient);
    try {
      const res = await fetch("/api/extract-tasks", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          clientName: client?.name,
          transcript,
        })
      });
      const data = await res.json();
      const parsed = data.tasks || [];
      setAiSuggestions(parsed.map((t,i) => ({...t,_id:i})));
      setSelectedSugg(parsed.map((_,i) => i));
      setAiDefaultDate("");
      setShowTranscript(false);
      setShowAiReview(true);
    } catch { alert("AI parsing failed. Please try again."); }
    setAiLoading(false);
  }, [transcript, transcriptClient]);

  const confirmAiTasks = () => {
    const wk = dateToWeekKey(aiDefaultDate);
    const toAdd = aiSuggestions.filter((_,i) => selectedSugg.includes(i)).map((t) => ({
      id:Date.now()+t._id, clientId:transcriptClient, title:t.title, hours:parseFloat(t.hours)||0,
      status:t.status||"To Do", notes:t.notes||"", date:aiDefaultDate, weekKey:wk,
    }));
    setTasks((p) => [...p,...toAdd]);
    setShowAiReview(false); setAiSuggestions([]); setTranscript(""); setTranscriptClient("");
  };

  const analyticsWeeks = weeksBack(6).map((o) => {
    const wk = getWeekKey(o);
    const wt = tasks.filter((t) => t.weekKey===wk);
    return { key:wk, label:getWeekLabel(wk), hrs:wt.reduce((a,t)=>a+t.hours,0) };
  });

  // Per-client unscheduled counts for sidebar badges
  const unschByClient = useMemo(() => {
    const m = {}; CLIENTS.forEach((c) => (m[c.id] = 0));
    unscheduledTasks.forEach((t) => (m[t.clientId] = (m[t.clientId]||0)+1));
    return m;
  }, [unscheduledTasks]);

  const VIEWS = [
    ["glance","Week Glance"],["capacity","Capacity"],["client","Per Client"],
    ["status","By Status"],["analytics","Analytics"],["notes","Updates & Notes"],
    ["unscheduled",`Unscheduled${unscheduledTasks.length?` (${unscheduledTasks.length})`:""}` ],
  ];

  return (
    <div style={{ minHeight:"100vh", background:"#0d1117", color:"#e6edf3", fontFamily:"'DM Mono',monospace" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Syne:wght@700;800&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:#0d1117}::-webkit-scrollbar-thumb{background:#30363d;border-radius:4px}
        .btn{cursor:pointer;border:none;border-radius:6px;font-family:inherit;font-size:12px;transition:all .15s}
        .btn:hover{opacity:.85;transform:translateY(-1px)}
        .btn:disabled{opacity:.38;cursor:not-allowed;transform:none}
        .card{background:#161b22;border:1px solid #21262d;border-radius:10px;padding:16px;margin-bottom:10px;transition:border-color .2s}
        .card:hover{border-color:#30363d}
        .task-row{display:flex;align-items:center;gap:8px;padding:7px 0;border-top:1px solid #21262d}
        .nb{background:none;border:1px solid #21262d;color:#8b949e;padding:6px 14px;border-radius:6px;cursor:pointer;font-family:inherit;font-size:12px;transition:all .15s}
        .nb:hover{border-color:#388bfd;color:#e6edf3}
        .nb.on{border-color:${ACCENT};color:${ACCENT};background:${ACCENT}18}
        .ov{position:fixed;inset:0;background:rgba(0,0,0,.78);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;z-index:100}
        .modal{background:#161b22;border:1px solid #30363d;border-radius:14px;padding:26px;width:500px;max-width:95vw;max-height:90vh;overflow-y:auto}
        .inp{background:#0d1117;border:1px solid #30363d;border-radius:6px;color:#e6edf3;padding:8px 12px;font-family:inherit;font-size:13px;width:100%;transition:border-color .15s;outline:none}
        .inp:focus{border-color:${ACCENT}}
        textarea.inp{resize:vertical}
        select.inp option{background:#161b22}
        input[type=date].inp::-webkit-calendar-picker-indicator{filter:invert(.6)}
        .sug{background:#0d1117;border:1px solid #21262d;border-radius:8px;padding:12px;margin-bottom:8px;cursor:pointer;transition:border-color .15s}
        .sug.on{border-color:${ACCENT}}
        .sug:hover{border-color:#388bfd}
        .pulse{animation:p 2s infinite}@keyframes p{0%,100%{opacity:1}50%{opacity:.45}}
        .unsch-row{display:flex;align-items:center;gap:10px;padding:10px 14px;background:#161b22;border:1px solid #21262d;border-radius:8px;margin-bottom:8px;flex-wrap:wrap}
        .unsch-row:hover{border-color:#388bfd}
        .date-inp{background:#0d1117;border:1px solid #30363d;border-radius:6px;color:#e6edf3;padding:5px 8px;font-family:inherit;font-size:11px;width:130px;outline:none;transition:border-color .15s}
        .date-inp:focus{border-color:${ACCENT}}
        input[type=date].date-inp::-webkit-calendar-picker-indicator{filter:invert(.6)}
        .sow-badge{display:inline-block;padding:2px 6px;border-radius:4px;font-size:9px;background:#388bfd22;color:#7eb8f7;margin-left:6px;letter-spacing:0.04em}
      `}</style>

      {/* ── Header ── */}
      <div style={{ borderBottom:"1px solid #21262d", padding:"16px 28px", display:"flex", alignItems:"center", justifyContent:"space-between", background:"#0d1117", position:"sticky", top:0, zIndex:50 }}>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ width:34, height:34, background:ACCENT, borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
            <span style={{ fontSize:17, fontWeight:800, color:"#0d1117", fontFamily:"'Syne',sans-serif" }}>S</span>
          </div>
          <div>
            <div style={{ fontFamily:"'Syne',sans-serif", fontSize:18, fontWeight:800, letterSpacing:"-0.02em" }}>Shah's Client Portal</div>
            <div style={{ fontSize:10, color:"#8b949e" }}>
              CarbonWeb · {CLIENTS.length} clients · {totalCap}h/wk cap
              {unscheduledTasks.length>0&&<span style={{ color:"#f59e0b", marginLeft:8 }}>⚠ {unscheduledTasks.length} unscheduled</span>}
            </div>
          </div>
        </div>
        <div style={{ display:"flex", gap:8 }}>
          <button className="btn" onClick={()=>setShowTranscript(true)} style={{ background:"#21262d", color:ACCENT, padding:"8px 14px", border:`1px solid ${ACCENT}44`, fontSize:11 }}>✦ AI from Transcript</button>
          <button className="btn" onClick={()=>openAdd()} style={{ background:"#238636", color:"#fff", padding:"8px 16px" }}>+ Add Task</button>
        </div>
      </div>

      {/* ── Week Nav ── */}
      <div style={{ padding:"12px 28px", borderBottom:"1px solid #21262d", display:"flex", alignItems:"center", gap:10 }}>
        <button className="nb" onClick={()=>setWeekOffset((w)=>w-1)}>← Prev</button>
        <div style={{ flex:1, textAlign:"center" }}>
          <span style={{ fontSize:13, color:weekOffset===0?ACCENT:"#e6edf3", fontWeight:500 }}>
            {weekOffset===0?"This Week":weekOffset===1?"Next Week":weekOffset===-1?"Last Week":"Week"} · {weekLabel}
          </span>
          {getWeekUpdate()&&<span style={{ fontSize:10, color:"#8b949e", marginLeft:10 }}>📝 has update</span>}
        </div>
        <button className="nb" onClick={()=>setWeekOffset((w)=>w+1)}>Next →</button>
        {weekOffset!==0&&<button className="nb on" onClick={()=>setWeekOffset(0)}>Today</button>}
      </div>

      {/* ── Tabs ── */}
      <div style={{ padding:"0 28px", borderBottom:"1px solid #21262d", display:"flex", overflowX:"auto" }}>
        {VIEWS.map(([v,label])=>(
          <button key={v} onClick={()=>{setView(v);setSelectedClient(null);}} style={{ background:"none", border:"none", borderBottom:view===v?`2px solid ${ACCENT}`:"2px solid transparent", color:view===v?ACCENT:"#8b949e", padding:"12px 14px", cursor:"pointer", fontFamily:"inherit", fontSize:12, transition:"all .15s", whiteSpace:"nowrap" }}>
            {label}
          </button>
        ))}
      </div>

      <div style={{ padding:"24px 28px" }}>

        {/* ════ WEEK GLANCE ════ */}
        {view==="glance"&&(
          <div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:10, marginBottom:20 }}>
              <StatCard label="Hours Logged" value={totalLogged.toFixed(1)} sub={`of ${totalCap}h cap`} accent={totalLogged>totalCap?"#f85149":ACCENT}/>
              <StatCard label="Tasks" value={weekTasks.length} sub={`${weekTasks.filter(t=>t.status==="Done").length} done`}/>
              <StatCard label="Utilization" value={`${totalCap>0?((totalLogged/totalCap)*100).toFixed(0):0}%`} accent="#60a5fa"/>
              <StatCard label="Over Cap" value={overClients.length} sub={overClients.length?overClients.map(c=>c.short).join(", "):"All clear"} accent={overClients.length?"#f85149":"#2ecc71"}/>
            </div>
            {CLIENTS.map((client)=>{
              const ct=clientTasksFor(client.id); const hrs=clientHours[client.id]||0; const pct=(hrs/client.cap)*100;
              return (
                <div key={client.id} className="card">
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:8 }}>
                    <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
                      <span style={{ fontSize:13, fontWeight:500 }}>{client.name}</span>
                      <Pill label={client.type} color={TYPE_COLORS[client.type]}/>
                      <span style={{ fontSize:10, color:"#484f58" }}>{client.dealId}</span>
                      {unschByClient[client.id]>0&&<span style={{ fontSize:10, color:"#f59e0b" }}>· {unschByClient[client.id]} unscheduled</span>}
                    </div>
                    <span style={{ fontSize:12, flexShrink:0, marginLeft:8 }}>
                      <span style={{ color:hrs>client.cap?"#f85149":"#e6edf3", fontWeight:600 }}>{hrs.toFixed(1)}</span>
                      <span style={{ color:"#8b949e" }}>/{client.cap}h</span>
                      {hrs>client.cap&&<span style={{ fontSize:10, color:"#f85149", marginLeft:6 }}>OVER</span>}
                    </span>
                  </div>
                  <Bar pct={pct} color={pct>100?"#f85149":pct>75?"#f59e0b":"#238636"}/>
                  {ct.map((t)=>(
                    <div key={t.id} className="task-row">
                      <span style={{ width:7, height:7, borderRadius:"50%", background:STATUS_META[t.status].dot, flexShrink:0 }}/>
                      <span style={{ flex:1, fontSize:12, cursor:"pointer" }} onClick={()=>openEdit(t)}>{t.title}</span>
                      {t.date&&<span style={{ fontSize:10, color:"#484f58" }}>{t.date}</span>}
                      <span style={{ fontSize:11, color:"#8b949e" }}>{t.hours}h</span>
                      <span style={{ padding:"2px 7px", borderRadius:20, fontSize:10, background:STATUS_META[t.status].bg, color:STATUS_META[t.status].text }}>{t.status}</span>
                    </div>
                  ))}
                  {ct.length===0&&<div style={{ fontSize:11, color:"#484f58", marginTop:8 }}>No scheduled tasks — <span style={{ color:"#388bfd", cursor:"pointer" }} onClick={()=>openAdd(client.id)}>+ add</span>{unschByClient[client.id]>0&&<span style={{ color:"#f59e0b", marginLeft:6 }}>· <span style={{ cursor:"pointer" }} onClick={()=>setView("unscheduled")}>assign dates to {unschByClient[client.id]} unscheduled</span></span>}</div>}
                </div>
              );
            })}
          </div>
        )}

        {/* ════ CAPACITY ════ */}
        {view==="capacity"&&(
          <div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, marginBottom:20 }}>
              <StatCard label="Total Logged" value={`${totalLogged.toFixed(1)}h`} sub={`${totalCap}h cap`} accent={ACCENT}/>
              <StatCard label="Remaining" value={`${Math.max(0,totalCap-totalLogged).toFixed(1)}h`}/>
              <StatCard label="Utilization" value={`${totalCap>0?((totalLogged/totalCap)*100).toFixed(0):0}%`} accent={totalLogged/totalCap>0.9?"#f85149":"#2ecc71"}/>
            </div>
            {[...CLIENTS].sort((a,b)=>(clientHours[b.id]/b.cap)-(clientHours[a.id]/a.cap)).map((client)=>{
              const hrs=clientHours[client.id]||0; const pct=(hrs/client.cap)*100;
              return (
                <div key={client.id} className="card">
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
                    <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                      <span style={{ fontSize:13, fontWeight:500 }}>{client.name}</span>
                      <Pill label={client.type} color={TYPE_COLORS[client.type]}/>
                    </div>
                    <span style={{ fontSize:12 }}>
                      <span style={{ color:hrs>client.cap?"#f85149":"#e6edf3", fontWeight:600 }}>{hrs.toFixed(1)}</span>
                      <span style={{ color:"#8b949e" }}> / {client.cap}h</span>
                      {hrs>client.cap&&<span style={{ marginLeft:8, color:"#f85149", fontSize:10 }}>⚠ +{(hrs-client.cap).toFixed(1)}h</span>}
                    </span>
                  </div>
                  <Bar pct={pct} color={pct>100?"#f85149":pct>75?"#f59e0b":"#238636"} h={6}/>
                  <div style={{ display:"flex", justifyContent:"space-between", marginTop:5, fontSize:10, color:"#8b949e" }}>
                    <span>{pct.toFixed(0)}% used</span><span>{Math.max(0,client.cap-hrs).toFixed(2)}h left</span><span>{clientTasksFor(client.id).length} tasks</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ════ PER CLIENT ════ */}
        {view==="client"&&(
          <div style={{ display:"flex", gap:14 }}>
            <div style={{ width:200, flexShrink:0 }}>
              {CLIENTS.map((c)=>{
                const hrs=clientHours[c.id]||0; const pct=(hrs/c.cap)*100;
                return (
                  <div key={c.id} onClick={()=>setSelectedClient(c.id)} style={{ padding:"10px 12px", borderRadius:8, marginBottom:6, cursor:"pointer", background:selectedClient===c.id?`${ACCENT}12`:"#161b22", border:`1px solid ${selectedClient===c.id?ACCENT:"#21262d"}`, transition:"all .15s" }}>
                    <div style={{ fontSize:12, fontWeight:500, color:selectedClient===c.id?ACCENT:"#e6edf3", marginBottom:4 }}>{c.short}</div>
                    <Bar pct={pct} color={pct>100?"#f85149":pct>75?"#f59e0b":"#238636"} h={3}/>
                    <div style={{ fontSize:10, color:"#8b949e", marginTop:3 }}>
                      {hrs.toFixed(1)}/{c.cap}h · {clientTasksFor(c.id).length} tasks
                      {unschByClient[c.id]>0&&<span style={{ color:"#f59e0b" }}> · {unschByClient[c.id]} unsch</span>}
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{ flex:1 }}>
              {!selectedClient?(
                <div style={{ color:"#484f58", fontSize:13, padding:30, textAlign:"center", border:"1px dashed #21262d", borderRadius:10 }}>← Select a client</div>
              ):(() => {
                const client=CLIENTS.find((c)=>c.id===selectedClient);
                const ct=clientTasksFor(selectedClient);
                const unsch=tasks.filter((t)=>t.clientId===selectedClient&&!t.date);
                const sowHours = SEED.filter((t)=>t.clientId===selectedClient).reduce((a,t)=>a+t.hours,0);
                return (
                  <div>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:16 }}>
                      <div>
                        <div style={{ fontFamily:"'Syne',sans-serif", fontSize:18, fontWeight:800 }}>{client.name}</div>
                        <div style={{ fontSize:11, color:"#8b949e", marginTop:2 }}>
                          {client.dealId} · {client.status} · {client.type}
                          {sowHours>0&&<span className="sow-badge">SOW: {sowHours}h total</span>}
                        </div>
                      </div>
                      <div style={{ display:"flex", gap:8 }}>
                        <button className="btn" onClick={()=>{setTranscriptClient(selectedClient);setShowTranscript(true);}} style={{ background:"#21262d", color:ACCENT, padding:"7px 12px", border:`1px solid ${ACCENT}44`, fontSize:11 }}>✦ AI Tasks</button>
                        <button className="btn" onClick={()=>openAdd(selectedClient)} style={{ background:"#238636", color:"#fff", padding:"7px 14px" }}>+ Task</button>
                      </div>
                    </div>
                    {unsch.length>0&&(
                      <div style={{ background:"#1a1500", border:"1px solid #f59e0b44", borderRadius:10, padding:14, marginBottom:14 }}>
                        <div style={{ fontSize:10, color:"#f59e0b", textTransform:"uppercase", letterSpacing:"0.07em", marginBottom:10 }}>⚠ {unsch.length} Unscheduled — assign a date to place in the right week</div>
                        {unsch.map((t)=>(
                          <div key={t.id} style={{ display:"flex", alignItems:"center", gap:10, padding:"7px 0", borderTop:"1px solid #2a2000", flexWrap:"wrap" }}>
                            <span style={{ flex:1, fontSize:12, minWidth:150 }}>{t.title}</span>
                            <span style={{ fontSize:11, color:"#8b949e" }}>{t.hours}h</span>
                            <span style={{ padding:"2px 7px", borderRadius:20, fontSize:10, background:STATUS_META[t.status].bg, color:STATUS_META[t.status].text }}>{t.status}</span>
                            <input type="date" className="date-inp" value={t.date||""} onChange={(e)=>updateDate(t.id,e.target.value)}/>
                            <button className="btn" onClick={()=>openEdit(t)} style={{ background:"#21262d", color:"#8b949e", padding:"4px 8px", fontSize:10 }}>✏</button>
                            <button className="btn" onClick={()=>deleteTask(t.id)} style={{ background:"#21262d", color:"#f85149", padding:"4px 8px", fontSize:10 }}>✕</button>
                          </div>
                        ))}
                      </div>
                    )}
                    {ct.length===0&&<div style={{ color:"#484f58", fontSize:13, padding:20, textAlign:"center", border:"1px dashed #30363d", borderRadius:8, marginBottom:12 }}>No scheduled tasks this week</div>}
                    {ct.map((t)=>(
                      <div key={t.id} style={{ background:"#161b22", border:"1px solid #21262d", borderRadius:8, padding:"12px 14px", marginBottom:8 }}>
                        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                          <div style={{ flex:1 }}>
                            <div style={{ fontSize:13, fontWeight:500, marginBottom:t.notes?3:0, cursor:"pointer" }} onClick={()=>openEdit(t)}>{t.title}</div>
                            {t.notes&&<div style={{ fontSize:11, color:"#8b949e", fontStyle:"italic" }}>{t.notes}</div>}
                            {t.date&&<div style={{ fontSize:10, color:"#484f58", marginTop:3 }}>📅 {t.date}</div>}
                          </div>
                          <div style={{ display:"flex", alignItems:"center", gap:8, marginLeft:12 }}>
                            <span style={{ fontSize:12, color:"#8b949e" }}>{t.hours}h</span>
                            <select className="inp" value={t.status} onChange={(e)=>updateStatus(t.id,e.target.value)} style={{ width:115, padding:"4px 8px", fontSize:11 }}>
                              {STATUS_OPTIONS.map((s)=><option key={s}>{s}</option>)}
                            </select>
                            <button className="btn" onClick={()=>deleteTask(t.id)} style={{ background:"#21262d", color:"#f85149", padding:"4px 8px", fontSize:11 }}>✕</button>
                          </div>
                        </div>
                      </div>
                    ))}
                    <div style={{ marginTop:14, background:"#161b22", border:"1px solid #21262d", borderRadius:10, padding:14 }}>
                      <div style={{ fontSize:10, color:"#8b949e", textTransform:"uppercase", letterSpacing:"0.07em", marginBottom:8 }}>Client Notes · {weekLabel}</div>
                      <textarea className="inp" placeholder={`Notes for ${client.short} this week…`} value={getNote(selectedClient)} onChange={(e)=>setNote(selectedClient,e.target.value)} style={{ minHeight:80, fontSize:12 }}/>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* ════ BY STATUS ════ */}
        {view==="status"&&(
          <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:14 }}>
            {STATUS_OPTIONS.map((status)=>{
              const st=weekTasks.filter((t)=>t.status===status); const col=STATUS_META[status];
              return (
                <div key={status} style={{ background:"#161b22", border:"1px solid #21262d", borderRadius:10, padding:16 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14, paddingBottom:10, borderBottom:"1px solid #21262d" }}>
                    <span style={{ width:8, height:8, borderRadius:"50%", background:col.dot }}/>
                    <span style={{ fontSize:11, fontWeight:600, color:col.text, textTransform:"uppercase", letterSpacing:"0.07em" }}>{status}</span>
                    <span style={{ marginLeft:"auto", fontSize:11, color:"#8b949e" }}>{st.length} · {st.reduce((a,t)=>a+t.hours,0).toFixed(1)}h</span>
                  </div>
                  {st.length===0&&<div style={{ fontSize:11, color:"#484f58", textAlign:"center", padding:"16px 0" }}>Empty</div>}
                  {st.map((t)=>{
                    const cl=CLIENTS.find((c)=>c.id===t.clientId);
                    return (
                      <div key={t.id} style={{ background:col.bg+"44", border:"1px solid #21262d", borderRadius:8, padding:"10px 12px", marginBottom:8, cursor:"pointer" }} onClick={()=>updateStatus(t.id,STATUS_OPTIONS[(STATUS_OPTIONS.indexOf(t.status)+1)%3])}>
                        <div style={{ fontSize:12, fontWeight:500, marginBottom:4 }}>{t.title}</div>
                        <div style={{ display:"flex", justifyContent:"space-between" }}>
                          <span style={{ fontSize:10, color:"#8b949e" }}>{cl?.short}</span>
                          <span style={{ fontSize:10, color:"#8b949e" }}>{t.hours}h</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        )}

        {/* ════ ANALYTICS ════ */}
        {view==="analytics"&&(
          <div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:10, marginBottom:20 }}>
              <StatCard label="All-Time Tasks" value={tasks.length}/>
              <StatCard label="All-Time Hours" value={tasks.reduce((a,t)=>a+t.hours,0).toFixed(1)} accent={ACCENT}/>
              <StatCard label="Done Rate" value={`${tasks.length?((tasks.filter(t=>t.status==="Done").length/tasks.length)*100).toFixed(0):0}%`} accent="#2ecc71"/>
              <StatCard label="Avg Hrs/Week" value={analyticsWeeks.length?(analyticsWeeks.reduce((a,w)=>a+w.hrs,0)/analyticsWeeks.length).toFixed(1):"0"} sub="last 6 weeks"/>
            </div>
            <div style={{ background:"#161b22", border:"1px solid #21262d", borderRadius:10, padding:20, marginBottom:14 }}>
              <div style={{ fontSize:10, color:"#8b949e", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:16 }}>Hours Logged — Last 6 Weeks</div>
              <div style={{ display:"flex", gap:6, alignItems:"flex-end", height:90 }}>
                {analyticsWeeks.map((w)=>{
                  const maxH=Math.max(...analyticsWeeks.map((x)=>x.hrs),1); const bh=Math.max((w.hrs/maxH)*70,2); const isCur=w.key===curWeekKey;
                  return (
                    <div key={w.key} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:3 }}>
                      <span style={{ fontSize:9, color:isCur?ACCENT:"#8b949e" }}>{w.hrs.toFixed(1)}</span>
                      <div style={{ width:"100%", height:bh, background:isCur?ACCENT:"#388bfd44", borderRadius:"3px 3px 0 0", border:isCur?`1px solid ${ACCENT}`:"1px solid #388bfd55", transition:"all .4s" }}/>
                      <span style={{ fontSize:8, color:isCur?ACCENT:"#484f58", textAlign:"center" }}>{w.label.split("–")[0].trim()}</span>
                    </div>
                  );
                })}
              </div>
            </div>
            {/* SOW Hours overview */}
            <div style={{ background:"#161b22", border:"1px solid #21262d", borderRadius:10, padding:20, marginBottom:14 }}>
              <div style={{ fontSize:10, color:"#8b949e", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:14 }}>SOW Hours — Per Client</div>
              {CLIENTS.map((client)=>{
                const sowH=SEED.filter((t)=>t.clientId===client.id).reduce((a,t)=>a+t.hours,0);
                const doneH=tasks.filter((t)=>t.clientId===client.id&&t.status==="Done").reduce((a,t)=>a+t.hours,0);
                const pct=sowH>0?(doneH/sowH)*100:0;
                return (
                  <div key={client.id} style={{ marginBottom:12 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, marginBottom:5 }}>
                      <span>{client.short} {sowH>0&&<span style={{ fontSize:10, color:"#484f58" }}>({sowH}h SOW)</span>}</span>
                      <span style={{ color:"#8b949e" }}>{doneH.toFixed(1)}h done · {tasks.filter(t=>t.clientId===client.id).length} tasks</span>
                    </div>
                    <Bar pct={sowH>0?pct:50} color={TYPE_COLORS[client.type]} h={5}/>
                  </div>
                );
              })}
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10 }}>
              {STATUS_OPTIONS.map((s)=>{
                const n=tasks.filter((t)=>t.status===s).length; const col=STATUS_META[s];
                return (
                  <div key={s} style={{ background:"#161b22", border:"1px solid #21262d", borderRadius:10, padding:16, textAlign:"center" }}>
                    <div style={{ fontSize:28, fontFamily:"'Syne',sans-serif", fontWeight:800, color:col.dot }}>{n}</div>
                    <div style={{ fontSize:11, color:col.text, marginTop:4, textTransform:"uppercase", letterSpacing:"0.06em" }}>{s}</div>
                    <div style={{ fontSize:10, color:"#8b949e", marginTop:2 }}>{tasks.length?((n/tasks.length)*100).toFixed(0):0}% of all</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ════ UPDATES & NOTES ════ */}
        {view==="notes"&&(
          <div>
            <div style={{ background:"#161b22", border:"1px solid #21262d", borderRadius:10, padding:20, marginBottom:16 }}>
              <div style={{ fontSize:10, color:"#8b949e", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:10 }}>Weekly Update · {weekLabel}</div>
              <textarea className="inp" placeholder="Overall update — what shipped, blockers, highlights, client feedback…" value={getWeekUpdate()} onChange={(e)=>setWeekUpdate(e.target.value)} style={{ minHeight:110, fontSize:13 }}/>
            </div>
            <div style={{ fontSize:10, color:"#8b949e", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:12 }}>Per-Client Notes · {weekLabel}</div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:12, marginBottom:24 }}>
              {CLIENTS.map((client)=>{
                const note=getNote(client.id); const hrs=clientHours[client.id]||0;
                return (
                  <div key={client.id} style={{ background:"#161b22", border:`1px solid ${note?ACCENT+"44":"#21262d"}`, borderRadius:10, padding:14, transition:"border-color .2s" }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
                      <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                        <span style={{ fontSize:13, fontWeight:500 }}>{client.name}</span>
                        <Pill label={client.type} color={TYPE_COLORS[client.type]}/>
                      </div>
                      <span style={{ fontSize:10, color:"#8b949e" }}>{hrs.toFixed(1)}/{client.cap}h</span>
                    </div>
                    <textarea className="inp" placeholder={`Notes for ${client.short}…`} value={note} onChange={(e)=>setNote(client.id,e.target.value)} style={{ minHeight:70, fontSize:12 }}/>
                  </div>
                );
              })}
            </div>
            {Object.entries(weekUpdates).filter(([k,v])=>k!==curWeekKey&&v).length>0&&(
              <div>
                <div style={{ fontSize:10, color:"#8b949e", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:10 }}>Past Updates Archive</div>
                {Object.entries(weekUpdates).filter(([k,v])=>k!==curWeekKey&&v).sort(([a],[b])=>b.localeCompare(a)).map(([k,v])=>(
                  <div key={k} style={{ background:"#161b22", border:"1px solid #21262d", borderRadius:8, padding:14, marginBottom:8 }}>
                    <div style={{ fontSize:10, color:ACCENT, marginBottom:6, textTransform:"uppercase", letterSpacing:"0.06em" }}>Week of {k}</div>
                    <div style={{ fontSize:12, color:"#c9d1d9", whiteSpace:"pre-wrap" }}>{v}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ════ UNSCHEDULED ════ */}
        {view==="unscheduled"&&(
          <div>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
              <div>
                <div style={{ fontFamily:"'Syne',sans-serif", fontSize:16, fontWeight:800 }}>Unscheduled Tasks</div>
                <div style={{ fontSize:11, color:"#8b949e", marginTop:2 }}>Pick a date — task moves to that week automatically</div>
              </div>
              {unscheduledTasks.length>0&&<div style={{ fontSize:12, color:"#f59e0b" }}>⚠ {unscheduledTasks.length} tasks need a date</div>}
            </div>
            {unscheduledTasks.length===0&&(
              <div style={{ color:"#484f58", fontSize:13, padding:30, textAlign:"center", border:"1px dashed #21262d", borderRadius:10 }}>🎉 All tasks are scheduled</div>
            )}
            {CLIENTS.map((client)=>{
              const ut=unscheduledTasks.filter((t)=>t.clientId===client.id);
              if (!ut.length) return null;
              const sowH=SEED.filter((t)=>t.clientId===client.id).reduce((a,t)=>a+t.hours,0);
              return (
                <div key={client.id} style={{ marginBottom:24 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10, paddingBottom:8, borderBottom:"1px solid #21262d" }}>
                    <span style={{ fontSize:13, fontWeight:600 }}>{client.name}</span>
                    <Pill label={client.type} color={TYPE_COLORS[client.type]}/>
                    <span style={{ fontSize:10, color:"#8b949e" }}>{ut.length} tasks · {ut.reduce((a,t)=>a+t.hours,0).toFixed(1)}h unscheduled</span>
                    {sowH>0&&<span className="sow-badge">SOW {sowH}h</span>}
                  </div>
                  {ut.map((t)=>(
                    <div key={t.id} className="unsch-row">
                      <span style={{ width:7, height:7, borderRadius:"50%", background:STATUS_META[t.status].dot, flexShrink:0 }}/>
                      <span style={{ flex:1, fontSize:12, minWidth:180 }}>{t.title}</span>
                      {t.notes&&<span style={{ fontSize:10, color:"#484f58", maxWidth:160, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", fontStyle:"italic" }}>{t.notes}</span>}
                      <span style={{ fontSize:11, color:"#8b949e", flexShrink:0 }}>{t.hours}h</span>
                      <span style={{ padding:"2px 7px", borderRadius:20, fontSize:10, background:STATUS_META[t.status].bg, color:STATUS_META[t.status].text, flexShrink:0 }}>{t.status}</span>
                      <input type="date" className="date-inp" value={t.date||""} onChange={(e)=>updateDate(t.id,e.target.value)} title="Set date → assigns to that week"/>
                      <button className="btn" onClick={()=>openEdit(t)} style={{ background:"#21262d", color:"#8b949e", padding:"5px 9px", fontSize:11 }}>✏</button>
                      <button className="btn" onClick={()=>deleteTask(t.id)} style={{ background:"#21262d", color:"#f85149", padding:"5px 9px", fontSize:11 }}>✕</button>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── ADD/EDIT TASK MODAL ── */}
      {showModal&&(
        <div className="ov" onClick={(e)=>e.target===e.currentTarget&&setShowModal(false)}>
          <div className="modal">
            <div style={{ fontFamily:"'Syne',sans-serif", fontSize:16, fontWeight:800, marginBottom:20 }}>{editId?"Edit Task":"Add Task"}</div>
            <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
              <div>
                <div style={{ fontSize:10, color:"#8b949e", marginBottom:6, textTransform:"uppercase", letterSpacing:"0.06em" }}>Client</div>
                <select className="inp" value={form.clientId} onChange={(e)=>setForm({...form,clientId:e.target.value})}>
                  <option value="">Select client…</option>
                  {CLIENTS.map((c)=><option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <div style={{ fontSize:10, color:"#8b949e", marginBottom:6, textTransform:"uppercase", letterSpacing:"0.06em" }}>Task Title</div>
                <input className="inp" placeholder="e.g. Board cleanup, Automation build…" value={form.title} onChange={(e)=>setForm({...form,title:e.target.value})}/>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
                <div>
                  <div style={{ fontSize:10, color:"#8b949e", marginBottom:6, textTransform:"uppercase", letterSpacing:"0.06em" }}>Hours</div>
                  <input className="inp" type="number" placeholder="0.5" step="0.25" value={form.hours} onChange={(e)=>setForm({...form,hours:e.target.value})}/>
                </div>
                <div>
                  <div style={{ fontSize:10, color:"#8b949e", marginBottom:6, textTransform:"uppercase", letterSpacing:"0.06em" }}>Status</div>
                  <select className="inp" value={form.status} onChange={(e)=>setForm({...form,status:e.target.value})}>
                    {STATUS_OPTIONS.map((s)=><option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <div style={{ fontSize:10, color:"#8b949e", marginBottom:6, textTransform:"uppercase", letterSpacing:"0.06em" }}>Date <span style={{ textTransform:"none", letterSpacing:0, color:"#484f58" }}>(task goes into that week)</span></div>
                <input type="date" className="inp" value={form.date} onChange={(e)=>setForm({...form,date:e.target.value})}/>
                {form.date&&<div style={{ fontSize:10, color:"#8b949e", marginTop:4 }}>→ Week of {getMondayOf(form.date)}</div>}
                {!form.date&&<div style={{ fontSize:10, color:"#f59e0b", marginTop:4 }}>No date = unscheduled</div>}
              </div>
              <div>
                <div style={{ fontSize:10, color:"#8b949e", marginBottom:6, textTransform:"uppercase", letterSpacing:"0.06em" }}>Notes (optional)</div>
                <input className="inp" placeholder="Any context…" value={form.notes} onChange={(e)=>setForm({...form,notes:e.target.value})}/>
              </div>
            </div>
            <div style={{ display:"flex", gap:10, marginTop:20, justifyContent:"flex-end" }}>
              <button className="btn" onClick={()=>setShowModal(false)} style={{ background:"#21262d", color:"#8b949e", padding:"8px 16px" }}>Cancel</button>
              <button className="btn" onClick={saveTask} disabled={!form.clientId||!form.title} style={{ background:"#238636", color:"#fff", padding:"8px 20px" }}>{editId?"Save Changes":"Add Task"}</button>
            </div>
          </div>
        </div>
      )}

      {/* ── AI TRANSCRIPT MODAL ── */}
      {showTranscript&&(
        <div className="ov" onClick={(e)=>e.target===e.currentTarget&&setShowTranscript(false)}>
          <div className="modal" style={{ width:560 }}>
            <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:6 }}>
              <span style={{ fontSize:20, color:ACCENT }}>✦</span>
              <div style={{ fontFamily:"'Syne',sans-serif", fontSize:16, fontWeight:800 }}>AI Task Extraction</div>
            </div>
            <div style={{ fontSize:12, color:"#8b949e", marginBottom:20 }}>Paste a Zoom transcript — AI extracts tasks with time estimates.</div>
            <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
              <div>
                <div style={{ fontSize:10, color:"#8b949e", marginBottom:6, textTransform:"uppercase", letterSpacing:"0.06em" }}>Client</div>
                <select className="inp" value={transcriptClient} onChange={(e)=>setTranscriptClient(e.target.value)}>
                  <option value="">Select client…</option>
                  {CLIENTS.map((c)=><option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <div style={{ fontSize:10, color:"#8b949e", marginBottom:6, textTransform:"uppercase", letterSpacing:"0.06em" }}>Zoom Transcript</div>
                <textarea className="inp" placeholder="Paste full Zoom transcript here…" value={transcript} onChange={(e)=>setTranscript(e.target.value)} style={{ minHeight:220, fontSize:12 }}/>
              </div>
            </div>
            <div style={{ display:"flex", gap:10, marginTop:20, justifyContent:"flex-end" }}>
              <button className="btn" onClick={()=>setShowTranscript(false)} style={{ background:"#21262d", color:"#8b949e", padding:"8px 16px" }}>Cancel</button>
              <button className="btn" onClick={handleTranscriptSubmit} disabled={!transcriptClient||!transcript.trim()||aiLoading} style={{ background:ACCENT, color:"#0d1117", padding:"8px 20px", fontWeight:700 }}>
                {aiLoading?<span className="pulse">Analyzing…</span>:"✦ Extract Tasks"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── AI REVIEW MODAL ── */}
      {showAiReview&&(
        <div className="ov" onClick={(e)=>e.target===e.currentTarget&&setShowAiReview(false)}>
          <div className="modal" style={{ width:560 }}>
            <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:6 }}>
              <span style={{ fontSize:20, color:ACCENT }}>✦</span>
              <div style={{ fontFamily:"'Syne',sans-serif", fontSize:16, fontWeight:800 }}>Review AI Tasks</div>
            </div>
            <div style={{ fontSize:12, color:"#8b949e", marginBottom:16 }}>{aiSuggestions.length} tasks found · {selectedSugg.length} selected · Click to toggle</div>
            <div style={{ maxHeight:300, overflowY:"auto", paddingRight:4 }}>
              {aiSuggestions.map((t,i)=>{
                const sel=selectedSugg.includes(i); const col=STATUS_META[t.status]||STATUS_META["To Do"];
                return (
                  <div key={i} className={`sug ${sel?"on":""}`} onClick={()=>setSelectedSugg((p)=>sel?p.filter((x)=>x!==i):[...p,i])}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                      <div style={{ display:"flex", gap:8, flex:1 }}>
                        <span style={{ color:sel?ACCENT:"#484f58", fontSize:14, marginTop:1 }}>{sel?"✓":"○"}</span>
                        <div style={{ flex:1 }}>
                          <div style={{ fontSize:13, fontWeight:500, marginBottom:t.notes?3:0 }}>{t.title}</div>
                          {t.notes&&<div style={{ fontSize:11, color:"#8b949e", fontStyle:"italic" }}>{t.notes}</div>}
                        </div>
                      </div>
                      <div style={{ display:"flex", gap:8, alignItems:"center", marginLeft:12, flexShrink:0 }}>
                        <span style={{ fontSize:11, color:"#8b949e" }}>{t.hours}h</span>
                        <span style={{ padding:"2px 7px", borderRadius:20, fontSize:10, background:col.bg, color:col.text }}>{t.status}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{ marginTop:14, padding:12, background:"#0d1117", border:"1px solid #30363d", borderRadius:8 }}>
              <div style={{ fontSize:10, color:"#8b949e", marginBottom:8, textTransform:"uppercase", letterSpacing:"0.06em" }}>Assign to week <span style={{ textTransform:"none", letterSpacing:0 }}>(optional)</span></div>
              <input type="date" className="inp" value={aiDefaultDate} onChange={(e)=>setAiDefaultDate(e.target.value)} style={{ width:200 }}/>
              {aiDefaultDate&&<div style={{ fontSize:10, color:"#8b949e", marginTop:4 }}>→ Week of {getMondayOf(aiDefaultDate)}</div>}
            </div>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginTop:16 }}>
              <button className="btn" onClick={()=>setSelectedSugg(aiSuggestions.map((_,i)=>i))} style={{ background:"none", color:"#8b949e", padding:"6px 0", fontSize:11 }}>Select All</button>
              <div style={{ display:"flex", gap:10 }}>
                <button className="btn" onClick={()=>setShowAiReview(false)} style={{ background:"#21262d", color:"#8b949e", padding:"8px 16px" }}>Cancel</button>
                <button className="btn" onClick={confirmAiTasks} disabled={!selectedSugg.length} style={{ background:ACCENT, color:"#0d1117", padding:"8px 20px", fontWeight:700 }}>Add {selectedSugg.length} Task{selectedSugg.length!==1?"s":""}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
