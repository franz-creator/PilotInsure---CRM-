import React, { useState, useEffect, useCallback } from "react";
// ─── SUPABASE CONFIG ──────────────────────────────────────────────────────────
const SUPA_URL  = "https://qwjclbjqmlfpyexhmqfw.supabase.co";
const SUPA_KEY  = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF3amNsYmpxbWxmcHlleGhtcWZ3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkxODc1MTAsImV4cCI6MjA5NDc2MzUxMH0.V1Vlt4C5eoTuE-zfyh3j3WiB0q3IcLipOkC7vSc9548";
const HEADERS   = { "Content-Type": "application/json", "apikey": SUPA_KEY, "Authorization": `Bearer ${SUPA_KEY}`, "Prefer": "return=representation" };

// REST helpers
const sbUrl = (table, query="") => `${SUPA_URL}/rest/v1/${table}${query}`;

const sbGet = async (table, query="") => {
  const r = await fetch(sbUrl(table, query), { headers: { ...HEADERS, "Accept": "application/json" } });
  if (!r.ok) throw new Error(`GET ${table}: ${r.status} ${await r.text()}`);
  return r.json();
};
const sbPost = async (table, body) => {
  const r = await fetch(sbUrl(table), { method:"POST", headers:HEADERS, body:JSON.stringify(body) });
  if (!r.ok) throw new Error(`POST ${table}: ${r.status} ${await r.text()}`);
  return r.json();
};
const sbPatch = async (table, id, body) => {
  const r = await fetch(sbUrl(table, `?id=eq.${id}`), { method:"PATCH", headers:HEADERS, body:JSON.stringify(body) });
  if (!r.ok) throw new Error(`PATCH ${table}: ${r.status} ${await r.text()}`);
  return r.json();
};
const sbDelete = async (table, id) => {
  const r = await fetch(sbUrl(table, `?id=eq.${id}`), { method:"DELETE", headers:HEADERS });
  if (!r.ok) throw new Error(`DELETE ${table}: ${r.status} ${await r.text()}`);
};

// ─── THEME ───────────────────────────────────────────────────────────────────
const T = {
  bg:"#080F1A", surface:"#0E1C2F", card:"#132540",
  border:"#1E3554", sky:"#3B82F6", amber:"#F59E0B", green:"#10B981",
  red:"#EF4444", purple:"#8B5CF6", teal:"#14B8A6",
  slate:"#64748B", fog:"#94A3B8", white:"#F1F5F9", text:"#CBD5E1",
};

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
const PIPELINE_STAGES = [
  { id:"inquiry",         label:"Inquiry",         color:T.sky,     icon:"📥" },
  { id:"discovery",       label:"Discovery",       color:T.amber,   icon:"🔍" },
  { id:"quoting",         label:"Quoting",         color:"#F97316", icon:"📋" },
  { id:"client_review",   label:"Client Review",   color:T.purple,  icon:"👁️" },
  { id:"quote_accepted",  label:"Quote Accepted",  color:T.teal,    icon:"✅" },
  { id:"underwriting",    label:"Underwriting",    color:"#06B6D4", icon:"🔬" },
  { id:"counter_offer",   label:"Counter Offer",   color:"#EC4899", icon:"↩️" },
  { id:"client_accepted", label:"Client Accepted", color:T.green,   icon:"🎉" },
  { id:"new_business",    label:"New Business",    color:"#22C55E", icon:"⭐" },
  { id:"declined",        label:"Declined",        color:T.red,     icon:"❌" },
];
const POLICY_TYPES   = ["Life Insurance","Loss of License","Life & Loss of License","Investment Business","Other"];
const COMM_METHODS   = ["Email","Phone","WhatsApp","SMS","In Person"];
const CLAIM_STATUSES = ["Lodged","Under Review","Awaiting Docs","Approved","Rejected","Paid Out"];
const SAST_TZ        = "Africa/Johannesburg";

// ─── HELPERS ─────────────────────────────────────────────────────────────────
const uid       = () => crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2,18);
const fmtZAR    = n => (n===""||n===null||n===undefined) ? "—" : `R\u00A0${Number(n).toLocaleString("en-ZA",{minimumFractionDigits:0,maximumFractionDigits:0})}`;
const fmtSAST   = iso => !iso ? "" : new Date(iso).toLocaleString("en-ZA",{timeZone:SAST_TZ,day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",hour12:false})+" SAST";
const todaySAST = () => new Date().toLocaleDateString("en-ZA",{timeZone:SAST_TZ,weekday:"long",year:"numeric",month:"long",day:"numeric"});
const daysUntil = d => d ? Math.ceil((new Date(d)-new Date())/86400000) : null;

// DB row → app object
const rowToProspect = r => ({
  id:r.id, name:r.name||"", phone:r.phone||"", email:r.email||"",
  company:r.company||"", dob:r.dob||"", idNumber:r.id_number||"",
  commMethod:r.comm_method||"Email", policyType:r.policy_type||"Life Insurance",
  premium:r.premium||"", commission:r.commission||"",
  stage:r.stage||"inquiry", assignee:r.assignee||"",
  inceptionDate:r.inception_date||"", notesLog:r.notes_log||[],
  createdAt:r.created_at||"",
});
const rowToClient = r => ({
  id:r.id, name:r.name||"", phone:r.phone||"", email:r.email||"",
  company:r.company||"", dob:r.dob||"", idNumber:r.id_number||"",
  commMethod:r.comm_method||"Email", policyType:r.policy_type||"Life Insurance",
  premium:r.premium||"", commission:r.commission||"",
  assignee:r.assignee||"", inceptionDate:r.inception_date||"",
  renewalDate:r.renewal_date||"", notesLog:r.notes_log||[], claims:r.claims||[],
});
const prospectToRow = p => ({
  name:p.name, phone:p.phone, email:p.email, company:p.company,
  dob:p.dob||null, id_number:p.idNumber, comm_method:p.commMethod,
  policy_type:p.policyType, premium:p.premium||null, commission:p.commission||null,
  stage:p.stage, assignee:p.assignee, inception_date:p.inceptionDate||null,
  notes_log:p.notesLog||[],
});
const clientToRow = c => ({
  name:c.name, phone:c.phone, email:c.email, company:c.company,
  dob:c.dob||null, id_number:c.idNumber, comm_method:c.commMethod,
  policy_type:c.policyType, premium:c.premium||null, commission:c.commission||null,
  assignee:c.assignee, inception_date:c.inceptionDate||null,
  renewal_date:c.renewalDate||null, notes_log:c.notesLog||[], claims:c.claims||[],
});

// ─── BASE UI ──────────────────────────────────────────────────────────────────
const Ic = ({d,size=16,color="currentColor"}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d}/></svg>
);
const IC = {
  dashboard:"M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  pipeline: "M22 12h-4l-3 9L9 3l-3 9H2",
  renewals: "M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15",
  claims:   "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  comms:    "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
  clients:  "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z",
  plus:     "M12 5v14M5 12h14",
  save:     "M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2zM17 21v-8H7v8M7 3v5h8",
  trash:    "M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2",
  close:    "M18 6L6 18M6 6l12 12",
  phone:    "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.72 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.63 1h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z",
  mail:     "M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zm18 2l-10 7L2 6",
  note:     "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M16 13H8M16 17H8M10 9H8",
  send:     "M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z",
  clock:    "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2",
  refresh:  "M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15",
};

const StagePill = ({stageId}) => {
  const s = PIPELINE_STAGES.find(x=>x.id===stageId)||PIPELINE_STAGES[0];
  return <span style={{background:s.color+"25",color:s.color,border:`1px solid ${s.color}50`,borderRadius:20,padding:"2px 10px",fontSize:10,fontWeight:700,letterSpacing:0.5,textTransform:"uppercase",whiteSpace:"nowrap"}}>{s.icon} {s.label}</span>;
};

const Avatar = ({name,size=28}) => {
  const initials=(name||"?").split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase();
  const hue=(name||"").split("").reduce((a,c)=>a+c.charCodeAt(0),0)%360;
  return <div style={{width:size,height:size,borderRadius:"50%",background:`hsl(${hue},52%,30%)`,border:`1.5px solid hsl(${hue},52%,46%)`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:size*0.36,fontWeight:800,color:"#fff",flexShrink:0}}>{initials}</div>;
};

const Btn = ({children,onClick,variant="primary",small,style:sx,disabled,loading}) => {
  const base={display:"inline-flex",alignItems:"center",gap:6,border:"none",borderRadius:8,cursor:disabled||loading?"not-allowed":"pointer",fontWeight:700,fontFamily:"inherit",transition:"all 0.15s",padding:small?"5px 12px":"8px 16px",fontSize:small?11:13,opacity:disabled||loading?0.5:1};
  const v={primary:{background:T.sky,color:"#fff"},ghost:{background:"transparent",color:T.fog,border:`1px solid ${T.border}`},danger:{background:T.red+"20",color:T.red,border:`1px solid ${T.red}50`}};
  return <button onClick={onClick} disabled={disabled||loading} style={{...base,...v[variant],...sx}}>{loading?"Saving…":children}</button>;
};

const Field = ({label,value,onChange,type="text",options,placeholder,required}) => (
  <div style={{display:"flex",flexDirection:"column",gap:4}}>
    <label style={{color:T.fog,fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:0.5}}>{label}{required&&<span style={{color:T.red}}> *</span>}</label>
    {options?(
      <select value={value} onChange={e=>onChange(e.target.value)} style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:8,color:T.white,padding:"8px 10px",fontSize:13,fontFamily:"inherit",outline:"none"}}>
        <option value="">— Select —</option>
        {options.map(o=><option key={o} value={o}>{o}</option>)}
      </select>
    ):(
      <input type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:8,color:T.white,padding:"8px 10px",fontSize:13,fontFamily:"inherit",outline:"none"}}/>
    )}
  </div>
);

const Overlay = ({title,onClose,children,wide}) => (
  <div style={{position:"fixed",inset:0,background:"#000000b0",zIndex:1000,display:"flex",alignItems:"flex-start",justifyContent:"center",padding:"20px 12px",overflowY:"auto"}}>
    <div style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:16,width:"100%",maxWidth:wide?800:560,padding:24}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
        <h3 style={{color:T.white,fontFamily:"'Playfair Display',Georgia,serif",fontSize:18,margin:0}}>{title}</h3>
        <button onClick={onClose} style={{background:"none",border:"none",color:T.slate,cursor:"pointer",padding:4}}><Ic d={IC.close} size={18} color={T.slate}/></button>
      </div>
      {children}
    </div>
  </div>
);

// ─── TOAST ────────────────────────────────────────────────────────────────────
const Toast = ({msg,type="success"}) => (
  <div style={{position:"fixed",bottom:24,right:24,zIndex:2000,background:type==="error"?T.red:T.green,color:"#fff",borderRadius:10,padding:"10px 18px",fontSize:13,fontWeight:600,boxShadow:"0 4px 20px #0008"}}>
    {type==="error"?"❌":"✅"} {msg}
  </div>
);

// ─── NOTES LOG ────────────────────────────────────────────────────────────────
const NotesLog = ({contactId,notesLog=[],onAddNote,currentStage,teamMembers,saving}) => {
  const [text,setText]=useState("");
  const [author,setAuthor]=useState(teamMembers[0]||"Me");
  const sorted=[...notesLog].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
  const submit=()=>{ if(!text.trim()) return; onAddNote(contactId,{id:uid(),text:text.trim(),author,createdAt:new Date().toISOString(),stage:currentStage||null}); setText(""); };
  return (
    <div style={{display:"flex",flexDirection:"column",gap:12}}>
      <div style={{background:T.bg,border:`1px solid ${T.border}`,borderRadius:10,padding:12}}>
        <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}>
          <Ic d={IC.clock} size={12} color={T.slate}/>
          <span style={{color:T.slate,fontSize:11}}>All notes saved in SAST (UTC+2 · Africa/Johannesburg)</span>
          <select value={author} onChange={e=>setAuthor(e.target.value)} style={{marginLeft:"auto",background:T.card,border:`1px solid ${T.border}`,borderRadius:6,color:T.fog,padding:"3px 8px",fontSize:11,fontFamily:"inherit",outline:"none"}}>
            {teamMembers.map(m=><option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <textarea value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&(e.metaKey||e.ctrlKey))submit();}} placeholder="Add a note… (Ctrl/⌘+Enter to save)" rows={3} style={{width:"100%",background:T.surface,border:`1px solid ${T.border}`,borderRadius:8,color:T.white,padding:"8px 10px",fontSize:13,fontFamily:"inherit",outline:"none",resize:"vertical",boxSizing:"border-box"}}/>
        <div style={{display:"flex",justifyContent:"flex-end",marginTop:8}}>
          <Btn onClick={submit} disabled={!text.trim()} loading={saving} small><Ic d={IC.send} size={12} color="#fff"/> Save Note</Btn>
        </div>
      </div>
      {sorted.length===0&&<div style={{color:T.slate,fontSize:12,textAlign:"center",padding:"16px 0"}}>No notes yet.</div>}
      {sorted.map(note=>{
        const stg=note.stage?PIPELINE_STAGES.find(s=>s.id===note.stage):null;
        return (
          <div key={note.id} style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:10,padding:"12px 14px"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:8,marginBottom:8}}>
              <div style={{display:"flex",gap:8,alignItems:"center"}}>
                <Avatar name={note.author} size={22}/>
                <span style={{color:T.fog,fontSize:12,fontWeight:700}}>{note.author}</span>
                {stg&&<span style={{background:stg.color+"20",color:stg.color,border:`1px solid ${stg.color}40`,borderRadius:10,padding:"1px 8px",fontSize:9,fontWeight:700,textTransform:"uppercase"}}>{stg.icon} {stg.label}</span>}
              </div>
              <span style={{color:T.slate,fontSize:10,whiteSpace:"nowrap",flexShrink:0}}>{fmtSAST(note.createdAt)}</span>
            </div>
            <p style={{color:T.text,fontSize:13,lineHeight:1.6,margin:0,whiteSpace:"pre-wrap"}}>{note.text}</p>
          </div>
        );
      })}
    </div>
  );
};

// ─── CONTACT MODAL ────────────────────────────────────────────────────────────
const ContactModal = ({contact,isClient,teamMembers,onClose,onSave,onAddNote,saving}) => {
  const [activeTab,setActiveTab]=useState("profile");
  const [form,setForm]=useState({...contact});
  const set=(k,v)=>setForm(f=>({...f,[k]:v}));
  const noteCount=(contact.notesLog||[]).length;
  return (
    <Overlay title={contact.name||"New Contact"} onClose={onClose} wide>
      <div style={{display:"flex",gap:4,marginBottom:20,borderBottom:`1px solid ${T.border}`,paddingBottom:10}}>
        {[{id:"profile",label:"Profile"},{id:"notes",label:`Notes (${noteCount})`}].map(t=>(
          <button key={t.id} onClick={()=>setActiveTab(t.id)} style={{background:activeTab===t.id?T.sky+"20":"transparent",border:activeTab===t.id?`1px solid ${T.sky}50`:"1px solid transparent",borderRadius:8,color:activeTab===t.id?T.sky:T.slate,padding:"6px 14px",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>{t.label}</button>
        ))}
        {!isClient&&contact.stage&&<div style={{marginLeft:"auto"}}><StagePill stageId={contact.stage}/></div>}
      </div>
      {activeTab==="profile"&&(
        <div style={{display:"flex",flexDirection:"column",gap:14}}>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
            <Field label="Full Name"          value={form.name}             onChange={v=>set("name",v)}          required/>
            <Field label="Phone"              value={form.phone}            onChange={v=>set("phone",v)}/>
            <Field label="Email"              value={form.email}            onChange={v=>set("email",v)}         type="email"/>
            <Field label="Company / Employer" value={form.company}          onChange={v=>set("company",v)}/>
            <Field label="Date of Birth"      value={form.dob}              onChange={v=>set("dob",v)}           type="date"/>
            <Field label="ID Number"          value={form.idNumber}         onChange={v=>set("idNumber",v)}/>
            <Field label="Preferred Comms"    value={form.commMethod}       onChange={v=>set("commMethod",v)}    options={COMM_METHODS}/>
            <Field label="Policy Type"        value={form.policyType}       onChange={v=>set("policyType",v)}    options={POLICY_TYPES}/>
            <Field label="Annual Premium (R)" value={form.premium}          onChange={v=>set("premium",v)}       type="number" placeholder="e.g. 85000"/>
            <Field label="Commission (R)"     value={form.commission}       onChange={v=>set("commission",v)}    type="number" placeholder="e.g. 12750"/>
            <Field label="Assignee"           value={form.assignee}         onChange={v=>set("assignee",v)}      options={teamMembers}/>
            <Field label="Inception Date"     value={form.inceptionDate}    onChange={v=>set("inceptionDate",v)} type="date"/>
            {!isClient&&<Field label="Pipeline Stage" value={form.stage} onChange={v=>set("stage",v)} options={PIPELINE_STAGES.map(s=>s.id)}/>}
            {isClient &&<Field label="Renewal Date"   value={form.renewalDate||""} onChange={v=>set("renewalDate",v)} type="date"/>}
          </div>
          <div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:4}}>
            <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
            <Btn onClick={()=>onSave(form)} loading={saving}><Ic d={IC.save} size={14} color="#fff"/> Save to Database</Btn>
          </div>
        </div>
      )}
      {activeTab==="notes"&&(
        <NotesLog contactId={contact.id} notesLog={contact.notesLog||[]} onAddNote={onAddNote} currentStage={contact.stage} teamMembers={teamMembers} saving={saving}/>
      )}
    </Overlay>
  );
};

// ─── STAT CARD ────────────────────────────────────────────────────────────────
const StatCard = ({label,value,sub,color,icon}) => (
  <div style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:12,padding:"16px 18px",flex:1,minWidth:130}}>
    <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:8}}>
      <div style={{background:color+"22",borderRadius:7,padding:6,fontSize:14}}>{icon}</div>
      <span style={{color:T.slate,fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:0.6}}>{label}</span>
    </div>
    <div style={{color:T.white,fontSize:22,fontWeight:800,fontFamily:"'Playfair Display',Georgia,serif",lineHeight:1}}>{value}</div>
    {sub&&<div style={{color:T.slate,fontSize:11,marginTop:3}}>{sub}</div>}
  </div>
);

// ─── PIPELINE ─────────────────────────────────────────────────────────────────
const PipelineView = ({prospects,teamMembers,onUpdate,onAddNote,saving}) => {
  const [dragging,setDragging]=useState(null);
  const [modal,setModal]=useState(null);
  const [search,setSearch]=useState("");
  const [filterA,setFilterA]=useState("");
  const filtered=prospects.filter(p=>(!search||p.name.toLowerCase().includes(search.toLowerCase()))&&(!filterA||p.assignee===filterA));
  const drop=(e,stageId)=>{e.preventDefault();if(dragging){const p=prospects.find(x=>x.id===dragging);if(p)onUpdate({...p,stage:stageId});}setDragging(null);};
  const emptyP=()=>({id:null,name:"",phone:"",email:"",company:"",dob:"",idNumber:"",commMethod:"Email",policyType:"Life Insurance",premium:"",commission:"",stage:"inquiry",assignee:"",inceptionDate:"",notesLog:[]});
  return (
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16,flexWrap:"wrap",gap:10}}>
        <div>
          <h2 style={{color:T.white,fontFamily:"'Playfair Display',Georgia,serif",fontSize:20,margin:0}}>Sales Pipeline</h2>
          <p style={{color:T.slate,fontSize:12,margin:"3px 0 0"}}>Drag cards between stages · click any card to edit profile & notes</p>
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center"}}>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search…" style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:8,color:T.white,padding:"7px 12px",fontSize:12,fontFamily:"inherit",outline:"none",width:130}}/>
          <select value={filterA} onChange={e=>setFilterA(e.target.value)} style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:8,color:T.fog,padding:"7px 10px",fontSize:12,fontFamily:"inherit",outline:"none"}}>
            <option value="">All</option>
            {teamMembers.map(m=><option key={m} value={m}>{m}</option>)}
          </select>
          <Btn onClick={()=>setModal("add")} small><Ic d={IC.plus} size={13} color="#fff"/> Add</Btn>
        </div>
      </div>
      <div style={{display:"flex",gap:10,overflowX:"auto",paddingBottom:12,alignItems:"flex-start"}}>
        {PIPELINE_STAGES.map(stage=>{
          const cards=filtered.filter(p=>p.stage===stage.id);
          const total=cards.reduce((s,p)=>s+Number(p.premium||0),0);
          return (
            <div key={stage.id} style={{minWidth:205,flex:"0 0 205px"}} onDragOver={e=>e.preventDefault()} onDrop={e=>drop(e,stage.id)}>
              <div style={{background:stage.color+"20",border:`1px solid ${stage.color}40`,borderRadius:"10px 10px 0 0",padding:"9px 12px"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <span style={{color:stage.color,fontSize:11,fontWeight:800,letterSpacing:0.5,textTransform:"uppercase"}}>{stage.icon} {stage.label}</span>
                  <span style={{background:stage.color+"30",color:stage.color,borderRadius:10,padding:"1px 7px",fontSize:10,fontWeight:700}}>{cards.length}</span>
                </div>
                {total>0&&<div style={{color:stage.color+"cc",fontSize:10,marginTop:2}}>{fmtZAR(total)}</div>}
              </div>
              <div style={{background:T.card,border:`1px solid ${T.border}`,borderTop:"none",borderRadius:"0 0 10px 10px",padding:8,minHeight:100}} >
                {cards.length===0&&<div style={{color:T.slate,fontSize:11,textAlign:"center",padding:"18px 0",opacity:0.4}}>Drop here</div>}
                {cards.map(p=>(
                  <div key={p.id} draggable onDragStart={e=>{setDragging(p.id);e.dataTransfer.effectAllowed="move";}} onClick={()=>setModal(p)}
                    style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:9,padding:"10px 11px",marginBottom:8,cursor:"pointer",opacity:dragging===p.id?0.4:1,transition:"border-color 0.15s"}}
                    onMouseEnter={e=>e.currentTarget.style.borderColor=stage.color}
                    onMouseLeave={e=>e.currentTarget.style.borderColor=T.border}
                  >
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{color:T.white,fontSize:13,fontWeight:700,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{p.name}</div>
                        <div style={{color:T.slate,fontSize:10,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{p.company}</div>
                      </div>
                      {p.assignee&&<Avatar name={p.assignee} size={20}/>}
                    </div>
                    <div style={{display:"flex",justifyContent:"space-between",marginTop:8}}>
                      <span style={{color:T.amber,fontSize:11,fontWeight:700}}>{fmtZAR(p.premium)}</span>
                      <span style={{color:T.green,fontSize:10}}>+{fmtZAR(p.commission)}</span>
                    </div>
                    {(p.notesLog||[]).length>0&&<div style={{display:"flex",alignItems:"center",gap:4,marginTop:6}}><Ic d={IC.note} size={10} color={T.slate}/><span style={{color:T.slate,fontSize:10}}>{p.notesLog.length} note{p.notesLog.length>1?"s":""}</span></div>}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {modal&&<ContactModal contact={modal==="add"?emptyP():modal} isClient={false} teamMembers={teamMembers} onClose={()=>setModal(null)} onSave={form=>{onUpdate(form);setModal(null);}} onAddNote={onAddNote} saving={saving}/>}
    </div>
  );
};

// ─── RENEWALS ─────────────────────────────────────────────────────────────────
const RenewalsView = ({clients,teamMembers,onUpdate,onAddNote,saving}) => {
  const [modal,setModal]=useState(null);
  const sorted=[...clients].filter(c=>c.renewalDate).sort((a,b)=>new Date(a.renewalDate)-new Date(b.renewalDate));
  const band=d=>{const days=daysUntil(d);if(days===null)return{label:"—",color:T.slate};if(days<0)return{label:"Overdue",color:T.red};if(days<=30)return{label:`${days}d`,color:T.red};if(days<=90)return{label:`${days}d`,color:T.amber};return{label:`${days}d`,color:T.green};};
  return (
    <div>
      <h2 style={{color:T.white,fontFamily:"'Playfair Display',Georgia,serif",fontSize:20,margin:"0 0 16px"}}>Renewals & Retention</h2>
      <div style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:12,overflow:"hidden"}}>
        <div style={{display:"grid",gridTemplateColumns:"2fr 1.5fr 1fr 1fr 1fr",padding:"10px 16px",borderBottom:`1px solid ${T.border}`}}>
          {["Client","Policy","Premium","Renewal","Status"].map(h=><span key={h} style={{color:T.slate,fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:0.5}}>{h}</span>)}
        </div>
        {sorted.map((c,i)=>{const b=band(c.renewalDate);return(
          <div key={c.id} onClick={()=>setModal(c)} style={{display:"grid",gridTemplateColumns:"2fr 1.5fr 1fr 1fr 1fr",padding:"12px 16px",borderBottom:i<sorted.length-1?`1px solid ${T.border}30`:"none",alignItems:"center",cursor:"pointer",transition:"background 0.15s"}}
            onMouseEnter={e=>e.currentTarget.style.background=T.surface} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
            <div><div style={{color:T.white,fontSize:13,fontWeight:600}}>{c.name}</div><div style={{color:T.slate,fontSize:10}}>{c.company}</div></div>
            <span style={{color:T.text,fontSize:12}}>{c.policyType}</span>
            <span style={{color:T.amber,fontSize:12,fontWeight:700}}>{fmtZAR(c.premium)}</span>
            <span style={{color:T.fog,fontSize:12}}>{c.renewalDate}</span>
            <span style={{color:b.color,fontSize:12,fontWeight:700}}>{b.label}</span>
          </div>
        );})}
        {sorted.length===0&&<div style={{color:T.slate,textAlign:"center",padding:32,fontSize:13}}>No renewal data yet</div>}
      </div>
      {modal&&<ContactModal contact={modal} isClient={true} teamMembers={teamMembers} onClose={()=>setModal(null)} onSave={form=>{onUpdate(form);setModal(null);}} onAddNote={onAddNote} saving={saving}/>}
    </div>
  );
};

// ─── CLAIMS ───────────────────────────────────────────────────────────────────
const ClaimsView = ({clients,onUpdate,saving}) => {
  const [modal,setModal]=useState(false);
  const [form,setForm]=useState({clientId:"",date:"",type:"",amount:"",status:"Lodged",notes:""});
  const allClaims=clients.flatMap(c=>(c.claims||[]).map(cl=>({...cl,clientName:c.name,clientId:c.id})));
  const SC={Lodged:T.sky,"Under Review":T.amber,"Awaiting Docs":T.purple,Approved:T.teal,Rejected:T.red,"Paid Out":T.green};
  const save=()=>{const cl={id:uid(),...form};const updated=clients.map(c=>c.id===form.clientId?{...c,claims:[...(c.claims||[]),cl]}:c);onUpdate(updated.find(c=>c.id===form.clientId));setModal(false);};
  return (
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
        <div><h2 style={{color:T.white,fontFamily:"'Playfair Display',Georgia,serif",fontSize:20,margin:0}}>Claims Tracker</h2><p style={{color:T.slate,fontSize:12,margin:"3px 0 0"}}>{allClaims.length} total claims</p></div>
        <Btn onClick={()=>setModal(true)} small><Ic d={IC.plus} size={13} color="#fff"/> Log Claim</Btn>
      </div>
      <div style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:12,overflow:"hidden"}}>
        {allClaims.length===0&&<div style={{color:T.slate,textAlign:"center",padding:32,fontSize:13}}>No claims logged yet</div>}
        {allClaims.map((cl,i)=>(
          <div key={cl.id} style={{padding:"12px 16px",borderBottom:i<allClaims.length-1?`1px solid ${T.border}30`:"none"}}>
            <div style={{display:"flex",justifyContent:"space-between",flexWrap:"wrap",gap:8}}>
              <div><span style={{color:T.white,fontSize:13,fontWeight:600}}>{cl.clientName}</span><span style={{color:T.slate,fontSize:11,marginLeft:8}}>{cl.type}</span></div>
              <div style={{display:"flex",gap:10,alignItems:"center"}}>
                <span style={{color:T.amber,fontSize:12,fontWeight:700}}>{fmtZAR(cl.amount)}</span>
                <span style={{background:(SC[cl.status]||T.slate)+"25",color:SC[cl.status]||T.slate,border:`1px solid ${(SC[cl.status]||T.slate)}50`,borderRadius:20,padding:"2px 9px",fontSize:10,fontWeight:700}}>{cl.status}</span>
              </div>
            </div>
            {cl.notes&&<div style={{color:T.slate,fontSize:11,marginTop:4,fontStyle:"italic"}}>{cl.notes}</div>}
            <div style={{color:T.slate,fontSize:10,marginTop:3}}>{cl.date}</div>
          </div>
        ))}
      </div>
      {modal&&(
        <Overlay title="Log New Claim" onClose={()=>setModal(false)}>
          <div style={{display:"flex",flexDirection:"column",gap:12}}>
            <Field label="Client" value={form.clientId} onChange={v=>setForm(f=>({...f,clientId:v}))} options={clients.map(c=>c.id)}/>
            {form.clientId&&<div style={{color:T.sky,fontSize:12}}>→ {clients.find(c=>c.id===form.clientId)?.name}</div>}
            <Field label="Date" value={form.date} onChange={v=>setForm(f=>({...f,date:v}))} type="date"/>
            <Field label="Claim Type" value={form.type} onChange={v=>setForm(f=>({...f,type:v}))} placeholder="e.g. Loss of License"/>
            <Field label="Amount (R)" value={form.amount} onChange={v=>setForm(f=>({...f,amount:v}))} type="number"/>
            <Field label="Status" value={form.status} onChange={v=>setForm(f=>({...f,status:v}))} options={CLAIM_STATUSES}/>
            <div style={{display:"flex",flexDirection:"column",gap:4}}>
              <label style={{color:T.fog,fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:0.5}}>Notes</label>
              <textarea value={form.notes} onChange={e=>setForm(f=>({...f,notes:e.target.value}))} rows={3} style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:8,color:T.white,padding:"8px 10px",fontSize:13,fontFamily:"inherit",outline:"none",resize:"vertical"}}/>
            </div>
            <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
              <Btn variant="ghost" onClick={()=>setModal(false)}>Cancel</Btn>
              <Btn onClick={save} loading={saving}>Save Claim</Btn>
            </div>
          </div>
        </Overlay>
      )}
    </div>
  );
};

// ─── COMMS ────────────────────────────────────────────────────────────────────
const CommsView = ({prospects,clients,teamMembers,onUpdateP,onUpdateC,onAddNote,saving}) => {
  const [modal,setModal]=useState(null);
  const active=[
    ...prospects.filter(p=>!["new_business","declined"].includes(p.stage)).map(p=>({...p,isProspect:true})),
    ...clients.map(c=>{const d=daysUntil(c.renewalDate);return d!==null&&d<=90?{...c,isProspect:false,urgencyDays:d}:null;}).filter(Boolean),
  ];
  return (
    <div>
      <div style={{marginBottom:16}}>
        <h2 style={{color:T.white,fontFamily:"'Playfair Display',Georgia,serif",fontSize:20,margin:0}}>Client Comms & Follow-ups</h2>
        <p style={{color:T.slate,fontSize:12,margin:"3px 0 0"}}>{active.length} contacts needing attention</p>
      </div>
      {active.length===0&&<div style={{color:T.slate,textAlign:"center",padding:48,fontSize:13,background:T.card,borderRadius:12,border:`1px solid ${T.border}`}}>All clear 🎉</div>}
      <div style={{display:"flex",flexDirection:"column",gap:10}}>
        {active.map(p=>{
          const lastNote=(p.notesLog||[]).sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt))[0];
          const uc=!p.isProspect?(p.urgencyDays<0?T.red:p.urgencyDays<=30?T.amber:T.sky):T.sky;
          return (
            <div key={p.id} onClick={()=>setModal(p)} style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:12,padding:"14px 16px",cursor:"pointer",transition:"border-color 0.15s"}}
              onMouseEnter={e=>e.currentTarget.style.borderColor=T.sky} onMouseLeave={e=>e.currentTarget.style.borderColor=T.border}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",flexWrap:"wrap",gap:8}}>
                <div style={{display:"flex",gap:10,alignItems:"center"}}>
                  <Avatar name={p.name} size={36}/>
                  <div><div style={{color:T.white,fontSize:14,fontWeight:700}}>{p.name}</div><div style={{color:T.slate,fontSize:11}}>{p.company} · {p.commMethod}</div></div>
                </div>
                <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
                  {p.isProspect&&<StagePill stageId={p.stage}/>}
                  {!p.isProspect&&<span style={{background:uc+"25",color:uc,border:`1px solid ${uc}50`,borderRadius:20,padding:"2px 10px",fontSize:10,fontWeight:700}}>Renews {p.renewalDate}</span>}
                  {p.assignee&&<Avatar name={p.assignee} size={22}/>}
                </div>
              </div>
              <div style={{display:"flex",gap:16,marginTop:10,alignItems:"center"}}>
                <a href={`tel:${p.phone}`} onClick={e=>e.stopPropagation()} style={{display:"flex",alignItems:"center",gap:4,color:T.sky,fontSize:12,textDecoration:"none"}}><Ic d={IC.phone} size={12} color={T.sky}/>{p.phone}</a>
                <a href={`mailto:${p.email}`} onClick={e=>e.stopPropagation()} style={{display:"flex",alignItems:"center",gap:4,color:T.sky,fontSize:12,textDecoration:"none"}}><Ic d={IC.mail} size={12} color={T.sky}/>{p.email}</a>
                {lastNote&&<span style={{marginLeft:"auto",color:T.slate,fontSize:10,display:"flex",alignItems:"center",gap:4}}><Ic d={IC.clock} size={10} color={T.slate}/>{fmtSAST(lastNote.createdAt)}</span>}
              </div>
              {lastNote&&<div style={{marginTop:8,color:T.fog,fontSize:12,fontStyle:"italic",borderLeft:`2px solid ${T.border}`,paddingLeft:10,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>"{lastNote.text}"</div>}
            </div>
          );
        })}
      </div>
      {modal&&<ContactModal contact={modal} isClient={!modal.isProspect} teamMembers={teamMembers} onClose={()=>setModal(null)} onSave={form=>{modal.isProspect?onUpdateP(form):onUpdateC(form);setModal(null);}} onAddNote={onAddNote} saving={saving}/>}
    </div>
  );
};

// ─── MASTER CLIENTS ───────────────────────────────────────────────────────────
const MasterClientsView = ({clients,teamMembers,onUpdate,onAddNote,saving}) => {
  const [modal,setModal]=useState(null);
  const [search,setSearch]=useState("");
  const filtered=clients.filter(c=>!search||c.name.toLowerCase().includes(search.toLowerCase()));
  const emptyC=()=>({id:null,name:"",phone:"",email:"",company:"",dob:"",idNumber:"",commMethod:"Email",policyType:"Life Insurance",premium:"",commission:"",assignee:"",inceptionDate:"",renewalDate:"",notesLog:[],claims:[]});
  return (
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16,flexWrap:"wrap",gap:10}}>
        <div><h2 style={{color:T.white,fontFamily:"'Playfair Display',Georgia,serif",fontSize:20,margin:0}}>Master Client Sheet</h2><p style={{color:T.slate,fontSize:12,margin:"3px 0 0"}}>{clients.length} clients on the book</p></div>
        <div style={{display:"flex",gap:8}}>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search…" style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:8,color:T.white,padding:"7px 12px",fontSize:12,fontFamily:"inherit",outline:"none"}}/>
          <Btn onClick={()=>setModal("add")} small><Ic d={IC.plus} size={13} color="#fff"/> Add Client</Btn>
        </div>
      </div>
      <div style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:12,overflow:"hidden"}}>
        {filtered.map((c,i)=>(
          <div key={c.id} onClick={()=>setModal(c)} style={{padding:"14px 18px",borderBottom:i<filtered.length-1?`1px solid ${T.border}30`:"none",display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:10,cursor:"pointer",transition:"background 0.15s"}}
            onMouseEnter={e=>e.currentTarget.style.background=T.surface} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
            <div style={{display:"flex",gap:12,alignItems:"center"}}>
              <Avatar name={c.name} size={38}/>
              <div>
                <div style={{color:T.white,fontSize:14,fontWeight:700}}>{c.name}</div>
                <div style={{color:T.slate,fontSize:11}}>{c.company} · {c.policyType}</div>
                <div style={{color:T.fog,fontSize:10,marginTop:2}}>{c.email} · {c.phone}</div>
              </div>
            </div>
            <div style={{display:"flex",gap:16,alignItems:"center"}}>
              <div style={{textAlign:"right"}}>
                <div style={{color:T.amber,fontSize:14,fontWeight:800}}>{fmtZAR(c.premium)}<span style={{color:T.slate,fontSize:10,fontWeight:400}}>/yr</span></div>
                <div style={{color:T.green,fontSize:11}}>+{fmtZAR(c.commission)}</div>
              </div>
              {c.renewalDate&&<div style={{textAlign:"right"}}><div style={{color:T.slate,fontSize:9,textTransform:"uppercase",letterSpacing:0.4}}>Renewal</div><div style={{color:T.fog,fontSize:12}}>{c.renewalDate}</div></div>}
              <div style={{display:"flex",gap:6,alignItems:"center"}}>
                {(c.notesLog||[]).length>0&&<span style={{color:T.slate,fontSize:10,display:"flex",alignItems:"center",gap:3}}><Ic d={IC.note} size={10} color={T.slate}/>{c.notesLog.length}</span>}
                {c.assignee&&<Avatar name={c.assignee} size={24}/>}
              </div>
            </div>
          </div>
        ))}
        {filtered.length===0&&<div style={{color:T.slate,textAlign:"center",padding:32,fontSize:13}}>No clients found</div>}
      </div>
      {modal&&<ContactModal contact={modal==="add"?emptyC():modal} isClient={true} teamMembers={teamMembers} onClose={()=>setModal(null)} onSave={form=>{onUpdate(form);setModal(null);}} onAddNote={onAddNote} saving={saving}/>}
    </div>
  );
};

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
const DashboardHome = ({prospects,clients,onNav}) => {
  const ap=clients.reduce((s,c)=>s+Number(c.premium||0),0);
  const ac=clients.reduce((s,c)=>s+Number(c.commission||0),0);
  const pp=prospects.filter(p=>p.stage!=="declined").reduce((s,p)=>s+Number(p.premium||0),0);
  const pc=prospects.filter(p=>p.stage!=="declined").reduce((s,p)=>s+Number(p.commission||0),0);
  const urgR=clients.filter(c=>{const d=daysUntil(c.renewalDate);return d!==null&&d<=60&&d>=0;});
  const ovR=clients.filter(c=>{const d=daysUntil(c.renewalDate);return d!==null&&d<0;});
  const aClaims=clients.flatMap(c=>c.claims||[]).filter(cl=>!["Paid Out","Rejected"].includes(cl.status));
  const ss=PIPELINE_STAGES.slice(0,6).map(s=>({...s,count:prospects.filter(p=>p.stage===s.id).length}));
  const mx=Math.max(...ss.map(s=>s.count),1);
  return (
    <div>
      <div style={{marginBottom:20}}>
        <h2 style={{color:T.white,fontFamily:"'Playfair Display',Georgia,serif",fontSize:22,margin:0}}>Good day ✈️</h2>
        <p style={{color:T.slate,fontSize:13,margin:"4px 0 0"}}>PilotInsure CRM · {todaySAST()} · SAST</p>
      </div>
      <div style={{display:"flex",gap:10,flexWrap:"wrap",marginBottom:20}}>
        <StatCard label="Book Premium"   value={fmtZAR(ap)} sub={`${fmtZAR(ac)} commission`}         color={T.amber}  icon="💰"/>
        <StatCard label="Pipeline Value" value={fmtZAR(pp)} sub={`${fmtZAR(pc)} potential comm.`}    color={T.sky}    icon="📈"/>
        <StatCard label="Active Clients" value={clients.length} sub="On the book"                    color={T.green}  icon="👥"/>
        <StatCard label="Open Leads"     value={prospects.filter(p=>!["new_business","declined"].includes(p.stage)).length} sub="In pipeline" color={T.purple} icon="🔥"/>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(280px,1fr))",gap:14}}>
        <div style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:12,padding:"16px 18px"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <h3 style={{color:T.white,fontSize:13,fontWeight:700,margin:0}}>Sales Funnel</h3>
            <Btn variant="ghost" small onClick={()=>onNav("pipeline")}>View →</Btn>
          </div>
          {ss.map(s=>(
            <div key={s.id} style={{display:"flex",alignItems:"center",gap:10,marginBottom:7}}>
              <div style={{width:6,height:6,borderRadius:"50%",background:s.color,flexShrink:0}}/>
              <span style={{color:T.fog,fontSize:12,flex:1}}>{s.label}</span>
              <div style={{background:T.surface,borderRadius:4,height:5,flex:2,overflow:"hidden"}}>
                <div style={{background:s.color,height:"100%",width:`${(s.count/mx)*100}%`,transition:"width 0.4s"}}/>
              </div>
              <span style={{color:T.slate,fontSize:11,width:18,textAlign:"right"}}>{s.count}</span>
            </div>
          ))}
        </div>
        <div style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:12,padding:"16px 18px"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <h3 style={{color:T.white,fontSize:13,fontWeight:700,margin:0}}>Renewals</h3>
            <Btn variant="ghost" small onClick={()=>onNav("renewals")}>View →</Btn>
          </div>
          {ovR.length>0&&<div style={{background:T.red+"15",border:`1px solid ${T.red}40`,borderRadius:8,padding:"7px 12px",marginBottom:8}}><span style={{color:T.red,fontSize:12,fontWeight:700}}>⚠️ {ovR.length} overdue</span></div>}
          {urgR.length===0&&ovR.length===0&&<div style={{color:T.green,fontSize:12}}>✅ No urgent renewals</div>}
          {urgR.slice(0,4).map(c=>(
            <div key={c.id} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:`1px solid ${T.border}30`}}>
              <span style={{color:T.text,fontSize:12}}>{c.name}</span>
              <span style={{color:T.amber,fontSize:11,fontWeight:700}}>{daysUntil(c.renewalDate)}d</span>
            </div>
          ))}
        </div>
        <div style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:12,padding:"16px 18px"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <h3 style={{color:T.white,fontSize:13,fontWeight:700,margin:0}}>Claims & Comms</h3>
            <Btn variant="ghost" small onClick={()=>onNav("claims")}>View →</Btn>
          </div>
          {aClaims.length===0&&<div style={{color:T.green,fontSize:12}}>✅ No active claims</div>}
          {aClaims.slice(0,3).map(cl=>(
            <div key={cl.id} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:`1px solid ${T.border}30`}}>
              <span style={{color:T.text,fontSize:12}}>{cl.clientName}</span>
              <span style={{color:T.amber,fontSize:11,fontWeight:700}}>{fmtZAR(cl.amount)}</span>
            </div>
          ))}
          <div style={{borderTop:`1px solid ${T.border}`,marginTop:12,paddingTop:10}}>
            <Btn variant="ghost" small onClick={()=>onNav("comms")} style={{width:"100%",justifyContent:"center"}}>💬 Comms & Follow-ups</Btn>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── SETTINGS ─────────────────────────────────────────────────────────────────
const SettingsView = ({teamMembers,onUpdateTeam,saving}) => {
  const [nm,setNm]=useState("");
  const save=()=>{if(nm.trim()){onUpdateTeam([...teamMembers,nm.trim()]);setNm("");}};
  return (
    <div>
      <h2 style={{color:T.white,fontFamily:"'Playfair Display',Georgia,serif",fontSize:20,margin:"0 0 20px"}}>Settings</h2>
      <div style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:12,padding:20,marginBottom:14}}>
        <h3 style={{color:T.fog,fontSize:13,fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 14px"}}>Team Members</h3>
        <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:16}}>
          {teamMembers.map(m=>(
            <div key={m} style={{display:"flex",justifyContent:"space-between",alignItems:"center",background:T.surface,border:`1px solid ${T.border}`,borderRadius:8,padding:"8px 14px"}}>
              <div style={{display:"flex",gap:10,alignItems:"center"}}><Avatar name={m} size={28}/><span style={{color:T.white,fontSize:13}}>{m}</span></div>
              <button onClick={()=>onUpdateTeam(teamMembers.filter(x=>x!==m))} style={{background:"none",border:"none",color:T.red+"80",cursor:"pointer"}}><Ic d={IC.trash} size={14} color={T.red+"80"}/></button>
            </div>
          ))}
        </div>
        <div style={{display:"flex",gap:8}}>
          <input value={nm} onChange={e=>setNm(e.target.value)} placeholder="Add team member…" onKeyDown={e=>{if(e.key==="Enter")save();}} style={{flex:1,background:T.surface,border:`1px solid ${T.border}`,borderRadius:8,color:T.white,padding:"8px 12px",fontSize:13,fontFamily:"inherit",outline:"none"}}/>
          <Btn onClick={save} loading={saving}>Add</Btn>
        </div>
      </div>
      <div style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:12,padding:20}}>
        <h3 style={{color:T.fog,fontSize:13,fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,margin:"0 0 12px"}}>Locale</h3>
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
          <div style={{background:T.surface,border:`1px solid ${T.green}50`,borderRadius:8,padding:"8px 14px",display:"flex",alignItems:"center",gap:8}}><div style={{width:8,height:8,borderRadius:"50%",background:T.green}}/><span style={{color:T.text,fontSize:12}}>SAST · UTC+2 · Africa/Johannesburg</span></div>
          <div style={{background:T.surface,border:`1px solid ${T.green}50`,borderRadius:8,padding:"8px 14px",display:"flex",alignItems:"center",gap:8}}><div style={{width:8,height:8,borderRadius:"50%",background:T.green}}/><span style={{color:T.text,fontSize:12}}>South African Rand · ZAR · R</span></div>
        </div>
      </div>
    </div>
  );
};

// ─── ROOT APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [tab,setTab]           = useState("dashboard");
  const [prospects,setProspects] = useState([]);
  const [clients,setClients]   = useState([]);
  const [team,setTeam]         = useState([]);
  const [loading,setLoading]   = useState(true);
  const [saving,setSaving]     = useState(false);
  const [toast,setToast]       = useState(null);
  const [dbError,setDbError]   = useState(null);

  const showToast = (msg,type="success") => { setToast({msg,type}); setTimeout(()=>setToast(null),3000); };

  // ── LOAD ALL DATA ──────────────────────────────────────────────────────────
  const loadAll = useCallback(async () => {
    setLoading(true);
    setDbError(null);
    try {
      const [pRows,cRows,tRows] = await Promise.all([
        sbGet("prospects","?order=created_at.asc"),
        sbGet("clients","?order=created_at.asc"),
        sbGet("team_members","?order=created_at.asc"),
      ]);
      setProspects(pRows.map(rowToProspect));
      setClients(cRows.map(rowToClient));
      setTeam(tRows.map(r=>r.name));
    } catch(e) {
      setDbError(e.message);
    } finally {
      setLoading(false);
    }
  },[]);

  useEffect(()=>{ loadAll(); },[loadAll]);

  // ── PROSPECT CRUD ──────────────────────────────────────────────────────────
  const upsertProspect = async (p) => {
    setSaving(true);
    try {
      if(!p.id) {
        const [row]=await sbPost("prospects",prospectToRow(p));
        setProspects(prev=>[...prev,rowToProspect(row)]);
      } else {
        await sbPatch("prospects",p.id,prospectToRow(p));
        setProspects(prev=>prev.map(x=>x.id===p.id?p:x));
      }
      showToast("Prospect saved ✓");
    } catch(e){ showToast(e.message,"error"); } finally { setSaving(false); }
  };

  // ── CLIENT CRUD ────────────────────────────────────────────────────────────
  const upsertClient = async (c) => {
    setSaving(true);
    try {
      if(!c.id) {
        const [row]=await sbPost("clients",clientToRow(c));
        setClients(prev=>[...prev,rowToClient(row)]);
      } else {
        await sbPatch("clients",c.id,clientToRow(c));
        setClients(prev=>prev.map(x=>x.id===c.id?c:x));
      }
      showToast("Client saved ✓");
    } catch(e){ showToast(e.message,"error"); } finally { setSaving(false); }
  };

  // ── NOTES ──────────────────────────────────────────────────────────────────
  const addNote = async (contactId, note) => {
    setSaving(true);
    // Optimistic update
    const isProspect = prospects.some(p=>p.id===contactId);
    if(isProspect){
      const updated = prospects.map(p=>p.id===contactId?{...p,notesLog:[...(p.notesLog||[]),note]}:p);
      setProspects(updated);
      const p = updated.find(x=>x.id===contactId);
      try { await sbPatch("prospects",contactId,{notes_log:p.notesLog}); showToast("Note saved ✓"); }
      catch(e){ showToast(e.message,"error"); }
    } else {
      const updated = clients.map(c=>c.id===contactId?{...c,notesLog:[...(c.notesLog||[]),note]}:c);
      setClients(updated);
      const c = updated.find(x=>x.id===contactId);
      try { await sbPatch("clients",contactId,{notes_log:c.notesLog}); showToast("Note saved ✓"); }
      catch(e){ showToast(e.message,"error"); }
    }
    setSaving(false);
  };

  // ── TEAM ───────────────────────────────────────────────────────────────────
  const updateTeam = async (newTeam) => {
    setSaving(true);
    try {
      // Sync: delete all, re-insert
      const existing = await sbGet("team_members");
      await Promise.all(existing.map(r=>sbDelete("team_members",r.id)));
      await Promise.all(newTeam.map(name=>sbPost("team_members",{name})));
      setTeam(newTeam);
      showToast("Team updated ✓");
    } catch(e){ showToast(e.message,"error"); } finally { setSaving(false); }
  };

  const NAV=[
    {id:"dashboard",label:"Dashboard",icon:IC.dashboard},
    {id:"pipeline", label:"Pipeline", icon:IC.pipeline},
    {id:"renewals", label:"Renewals", icon:IC.renewals},
    {id:"claims",   label:"Claims",   icon:IC.claims},
    {id:"comms",    label:"Comms",    icon:IC.comms},
    {id:"clients",  label:"Clients",  icon:IC.clients},
    {id:"settings", label:"Settings", icon:IC.settings},
  ];

  // ── LOADING / ERROR SCREENS ─────────────────────────────────────────────────
  if(loading) return (
    <div style={{minHeight:"100vh",background:T.bg,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",fontFamily:"'Sora',sans-serif"}}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=Sora:wght@400;600;700&display=swap');*{box-sizing:border-box;margin:0;padding:0;}`}</style>
      <div style={{fontSize:32,marginBottom:16}}>✈️</div>
      <div style={{color:T.fog,fontSize:14,fontWeight:600}}>Connecting to database…</div>
      <div style={{color:T.slate,fontSize:12,marginTop:8}}>PilotInsure CRM · Supabase</div>
    </div>
  );

  if(dbError) return (
    <div style={{minHeight:"100vh",background:T.bg,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",fontFamily:"'Sora',sans-serif",padding:24}}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700&display=swap');*{box-sizing:border-box;margin:0;padding:0;}`}</style>
      <div style={{fontSize:32,marginBottom:16}}>⚠️</div>
      <div style={{color:T.red,fontSize:16,fontWeight:700,marginBottom:8}}>Database connection failed</div>
      <div style={{color:T.slate,fontSize:12,marginBottom:16,textAlign:"center",maxWidth:400}}>{dbError}</div>
      <div style={{color:T.fog,fontSize:12,marginBottom:16,textAlign:"center",maxWidth:400}}>Make sure your SQL schema has been run in Supabase and that Row Level Security policies are in place.</div>
      <Btn onClick={loadAll}><Ic d={IC.refresh} size={14} color="#fff"/> Retry Connection</Btn>
    </div>
  );

  return (
    <div style={{display:"flex",minHeight:"100vh",background:T.bg,fontFamily:"'Sora','Helvetica Neue',sans-serif",color:T.white}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=Sora:wght@400;500;600;700;800&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        ::-webkit-scrollbar{width:4px;height:4px;}
        ::-webkit-scrollbar-thumb{background:#1E3554;border-radius:4px;}
        input::placeholder,textarea::placeholder{color:#475569;}
        select option{background:#0E1C2F;}
      `}</style>

      {/* Sidebar */}
      <div style={{width:200,background:T.surface,borderRight:`1px solid ${T.border}`,display:"flex",flexDirection:"column",flexShrink:0,position:"sticky",top:0,height:"100vh"}}>
        <div style={{padding:"20px 18px 16px",borderBottom:`1px solid ${T.border}`}}>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <div style={{background:"linear-gradient(135deg,#3B82F6,#1d4ed8)",borderRadius:8,padding:"6px 8px",fontSize:16}}>✈️</div>
            <div>
              <div style={{color:T.white,fontFamily:"'Playfair Display',Georgia,serif",fontSize:14,fontWeight:700}}>PilotInsure</div>
              <div style={{color:T.slate,fontSize:9,letterSpacing:1,textTransform:"uppercase"}}>CRM Platform</div>
            </div>
          </div>
        </div>
        <nav style={{flex:1,padding:"12px 10px",display:"flex",flexDirection:"column",gap:2}}>
          {NAV.map(n=>(
            <button key={n.id} onClick={()=>setTab(n.id)} style={{display:"flex",alignItems:"center",gap:10,background:tab===n.id?T.sky+"18":"transparent",border:tab===n.id?`1px solid ${T.sky}40`:"1px solid transparent",borderRadius:9,padding:"9px 12px",cursor:"pointer",color:tab===n.id?T.sky:T.slate,fontSize:13,fontWeight:tab===n.id?700:500,fontFamily:"inherit",textAlign:"left",transition:"all 0.15s"}}
              onMouseEnter={e=>{if(tab!==n.id){e.currentTarget.style.background=T.card;e.currentTarget.style.color=T.fog;}}}
              onMouseLeave={e=>{if(tab!==n.id){e.currentTarget.style.background="transparent";e.currentTarget.style.color=T.slate;}}}
            ><Ic d={n.icon} size={15} color={tab===n.id?T.sky:T.slate}/>{n.label}</button>
          ))}
        </nav>
        <div style={{padding:"10px 16px",borderTop:`1px solid ${T.border}`}}>
          <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:4}}>
            <div style={{width:6,height:6,borderRadius:"50%",background:T.green}}/>
            <span style={{color:T.green,fontSize:10,fontWeight:600}}>Connected · Supabase</span>
          </div>
          <div style={{color:T.slate,fontSize:10}}>🇿🇦 SAST · ZAR</div>
          <div style={{color:T.slate,fontSize:10,marginTop:2}}>{clients.length} clients · {prospects.filter(p=>p.stage!=="declined").length} prospects</div>
        </div>
      </div>

      {/* Main */}
      <div style={{flex:1,overflowX:"hidden",overflowY:"auto",padding:"24px 28px"}}>
        {tab==="dashboard"&&<DashboardHome prospects={prospects} clients={clients} onNav={setTab}/>}
        {tab==="pipeline" &&<PipelineView  prospects={prospects} teamMembers={team} onUpdate={upsertProspect} onAddNote={addNote} saving={saving}/>}
        {tab==="renewals" &&<RenewalsView  clients={clients} teamMembers={team} onUpdate={upsertClient} onAddNote={addNote} saving={saving}/>}
        {tab==="claims"   &&<ClaimsView    clients={clients} onUpdate={upsertClient} saving={saving}/>}
        {tab==="comms"    &&<CommsView     prospects={prospects} clients={clients} teamMembers={team} onUpdateP={upsertProspect} onUpdateC={upsertClient} onAddNote={addNote} saving={saving}/>}
        {tab==="clients"  &&<MasterClientsView clients={clients} teamMembers={team} onUpdate={upsertClient} onAddNote={addNote} saving={saving}/>}
        {tab==="settings" &&<SettingsView  teamMembers={team} onUpdateTeam={updateTeam} saving={saving}/>}
      </div>

      {toast&&<Toast msg={toast.msg} type={toast.type}/>}
    </div>
  );
}
