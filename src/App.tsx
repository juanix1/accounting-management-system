import { useEffect, useState, type FormEvent, type CSSProperties } from "react";
import { authClient } from "./platform/neon-auth";
const p={"repo":"accounting-management-system","brand":"Balance","tag":"FINANCE & CONTROL","accent":"#256b57","bg":"#f1f4f0","nav":["Overview","General ledger","Sales","Purchases","Banking","Reports"],"headline":"A reliable view of what the books say.","metrics":[["Cash position","KES 2.46M","Across 4 accounts"],["Receivables","KES 684K","KES 92K overdue"],["Unreconciled","23 lines","2 bank statements"]],"records":[["JE-2027-001","Opening balance review","KES 0.00","Draft"],["INV-1042","Kifaru Supplies","KES 48,600","Issued"],["PAY-0881","Rent · January","KES 35,000","Matched"]]} as const;
export default function App(){
 const {data:session,isPending}=authClient.useSession();
 const [workspaceLoading,setWorkspaceLoading]=useState(true);
 const [workspaces,setWorkspaces]=useState<{scope_id:string;workspace_name:string;role:string}[]>([]);
 const [selectedWorkspaceId,setSelectedWorkspaceId]=useState("");
 const [workspaceAccess,setWorkspaceAccess]=useState(false);
 const [workspaceMessage,setWorkspaceMessage]=useState("Checking your workspace access…");
 const [workspaceName,setWorkspaceName]=useState("");
 const [workspaceBusy,setWorkspaceBusy]=useState(false);
 const [overview,setOverview]=useState<{metrics:string[][];records:string[][];periods?:{id:string;name:string;starts_on:string;ends_on:string}[];accounts?:{id:string;code:string;name:string;account_type:string}[];draftJournals?:{id:string;entry_number:string;description:string;entry_date:string}[]}|null>(null);
 const [overviewStatus,setOverviewStatus]=useState<"loading"|"ready"|"error">("loading");
 const [createBusy,setCreateBusy]=useState(false);
 const [createMessage,setCreateMessage]=useState("");
 const [trialBalance,setTrialBalance]=useState<any>(null);
 useEffect(()=>{
  let cancelled=false;
  async function checkWorkspace(){
   setWorkspaceLoading(true);setWorkspaceAccess(false);
   if(!session?.user){setWorkspaceLoading(false);setWorkspaceAccess(false);return;}
   try{
    const tokenResult=await authClient.token();
    const token=tokenResult.data?.token;
    if(!token)throw new Error("Could not verify your secure session. Please sign in again.");
    const result=await fetch("/api/me",{headers:{Authorization:"Bearer "+token,"x-workspace-id":selectedWorkspaceId}});
    const body=await result.json();
    if(!result.ok)throw new Error(body.error||"Workspace access is unavailable.");
    if(!cancelled){const available=Array.isArray(body.memberships)?body.memberships.filter((m:any)=>typeof m.scope_id==="string"&&typeof m.workspace_name==="string"):[];setWorkspaces(available);const saved=window.localStorage.getItem("active-workspace");const selected=available.find((m:any)=>m.scope_id===saved)?.scope_id??(available.length===1?available[0].scope_id:"");setSelectedWorkspaceId(selected);setWorkspaceAccess(Boolean(selected));setWorkspaceMessage(available.length>1&&!selected?"Select the workplace you want to open.":"Workspace access verified.");}
   }catch(error){
    if(!cancelled){setWorkspaceAccess(false);setWorkspaceMessage(error instanceof Error?error.message:"Unable to verify workspace access.");}
   }finally{if(!cancelled)setWorkspaceLoading(false);}
  }
  checkWorkspace();
  return ()=>{cancelled=true;};
 },[session?.user?.id]);
 useEffect(()=>{
  let cancelled=false;
  if(!session?.user||!workspaceAccess){setOverview(null);setOverviewStatus("loading");return;}
  setOverviewStatus("loading");
  async function loadOverview(){
   try{
    const tokenResult=await authClient.token();
    const token=tokenResult.data?.token;
    if(!token)throw new Error("Secure session unavailable.");
    const result=await fetch("/api/overview",{headers:{Authorization:"Bearer "+token,"x-workspace-id":selectedWorkspaceId}});
    const body=await result.json();
    if(!result.ok)throw new Error(body.error||"Live workspace data is unavailable.");
    if(!cancelled){setOverview({metrics:Array.isArray(body.metrics)?body.metrics:[],records:Array.isArray(body.records)?body.records:[],periods:Array.isArray(body.periods)?body.periods:[],accounts:Array.isArray(body.accounts)?body.accounts:[],draftJournals:Array.isArray(body.draftJournals)?body.draftJournals:[]});setOverviewStatus("ready");}
   }catch{
    if(!cancelled){setOverview(null);setOverviewStatus("error");}
   }
  }
  loadOverview();
  return ()=>{cancelled=true;};
 },[workspaceAccess,selectedWorkspaceId,session?.user?.id]);
 function selectWorkspace(id:string){setSelectedWorkspaceId(id);if(id)window.localStorage.setItem("active-workspace",id);else window.localStorage.removeItem("active-workspace");setWorkspaceAccess(Boolean(id));setWorkspaceMessage(id?"Workspace access verified.":"Choose a workplace to continue.");}
 async function createRecord(e:FormEvent<HTMLFormElement>){
  e.preventDefault();
  const form=e.currentTarget;
  setCreateBusy(true);setCreateMessage("");
  try{
   const tokenResult=await authClient.token();
   const token=tokenResult.data?.token;
   if(!token)throw new Error("Your secure session has expired. Sign in again.");
   const payload:any=Object.fromEntries(new FormData(form).entries());
   const endpoint=payload.kind==="journal"?"/api/create-journal":"/api/create-record";
   const result=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token,"x-workspace-id":selectedWorkspaceId},body:JSON.stringify(payload)});
   const body=await result.json();
   if(!result.ok)throw new Error(body.error||"The record could not be saved.");
   form.reset();
   setCreateMessage("Saved successfully.");
   try{
    const freshToken=await authClient.token();
    const refreshed=await fetch("/api/overview",{headers:{Authorization:"Bearer "+freshToken.data?.token,"x-workspace-id":selectedWorkspaceId}});
    if(refreshed.ok){const data=await refreshed.json();setOverview({metrics:Array.isArray(data.metrics)?data.metrics:[],records:Array.isArray(data.records)?data.records:[],periods:Array.isArray(data.periods)?data.periods:[],accounts:Array.isArray(data.accounts)?data.accounts:[],draftJournals:Array.isArray(data.draftJournals)?data.draftJournals:[]});setOverviewStatus("ready");}
   }catch{}
  }catch(error){setCreateMessage(error instanceof Error?error.message:"The record could not be saved.");}
  finally{setCreateBusy(false);}
 }
 async function postJournal(id:string){setCreateBusy(true);setCreateMessage("");try{const t=await authClient.token();const token=t.data?.token;if(!token)throw new Error("Your secure session has expired. Sign in again.");
  const result=await fetch("/api/post-journal",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token,"x-workspace-id":selectedWorkspaceId},body:JSON.stringify({journal_id:id})});const body=await result.json();if(!result.ok)throw new Error(body.error||"Journal could not be posted.");
  setCreateMessage("Journal posted to the ledger.");const fresh=await authClient.token();const refreshed=await fetch("/api/overview",{headers:{Authorization:"Bearer "+fresh.data?.token,"x-workspace-id":selectedWorkspaceId}});if(refreshed.ok){const data=await refreshed.json();setOverview({metrics:Array.isArray(data.metrics)?data.metrics:[],records:Array.isArray(data.records)?data.records:[],periods:Array.isArray(data.periods)?data.periods:[],accounts:Array.isArray(data.accounts)?data.accounts:[],draftJournals:Array.isArray(data.draftJournals)?data.draftJournals:[]});}
 }catch(error){setCreateMessage(error instanceof Error?error.message:"Journal could not be posted.");}finally{setCreateBusy(false);}}
 async function loadTrialBalance(e:FormEvent<HTMLFormElement>){e.preventDefault();const periodId=String(new FormData(e.currentTarget).get("period_id")||"");setCreateBusy(true);setCreateMessage("");try{const t=await authClient.token();if(!t.data?.token)throw new Error("Your secure session has expired.");const r=await fetch("/api/trial-balance?period_id="+encodeURIComponent(periodId),{headers:{Authorization:"Bearer "+t.data.token,"x-workspace-id":selectedWorkspaceId}});const b=await r.json();if(!r.ok)throw new Error(b.error||"Trial balance could not be generated.");setTrialBalance(b);}catch(e){setCreateMessage(e instanceof Error?e.message:"Trial balance could not be generated.");}finally{setCreateBusy(false);}}
 async function createWorkspace(e:FormEvent){
  e.preventDefault();setWorkspaceBusy(true);setWorkspaceMessage("");
  try{
   const tokenResult=await authClient.token();
   const token=tokenResult.data?.token;
   if(!token)throw new Error("Your session could not be verified. Please sign in again.");
   const result=await fetch("/api/create-workspace",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token,"x-workspace-id":selectedWorkspaceId},body:JSON.stringify({name:workspaceName})});
   const body=await result.json();
   if(!result.ok)throw new Error(body.error||"Workspace setup failed.");
   const refreshedToken=await authClient.token();const membershipResponse=await fetch("/api/me",{headers:{Authorization:"Bearer "+refreshedToken.data?.token}});const membershipBody=await membershipResponse.json();if(!membershipResponse.ok)throw new Error(membershipBody.error||"Workspace was created but membership could not be refreshed.");const available=Array.isArray(membershipBody.memberships)?membershipBody.memberships.filter((m:any)=>typeof m.scope_id==="string"&&typeof m.workspace_name==="string"):[];setWorkspaces(available);setSelectedWorkspaceId(available[0]?.scope_id??"");if(available[0]?.scope_id)window.localStorage.setItem("active-workspace",available[0].scope_id);setWorkspaceAccess(available.length>0);setWorkspaceMessage("Workspace created successfully.");
  }catch(error){setWorkspaceMessage(error instanceof Error?error.message:"Workspace setup failed.");}
  finally{setWorkspaceBusy(false);}
 }

 const [email,setEmail]=useState("");const [password,setPassword]=useState("");const [fullName,setFullName]=useState("");const [mode,setMode]=useState<"signin"|"signup">("signin");const [error,setError]=useState("");const [busy,setBusy]=useState(false);const [active,setActive]=useState<string>(p.nav[0]);
 async function signIn(e:FormEvent){
  e.preventDefault();setBusy(true);setError("");
  try{
   if(mode==="signup"){
    if(fullName.trim().length<2)throw new Error("Enter your full name.");
    const created=await authClient.signUp.email({email,password,name:fullName.trim()});
    if(created.error)throw new Error(created.error.message||"Account creation failed.");
   }
   const result=await authClient.signIn.email({email,password});
   if(result.error)throw new Error(result.error.message||"Sign-in failed. Check your details.");
  }catch(error){setError(error instanceof Error?error.message:"Unable to complete authentication.");}
  finally{setBusy(false);}
 }
 if(isPending||workspaceLoading)return <div className="auth-page">Checking secure workspace access…</div>;
 if(session?.user&&!workspaceAccess&&workspaces.length>1)return <div className="auth-page"><section className="login"><p className="eyebrow">WORKSPACE SELECTION</p><h1>Choose a workplace.</h1><p>Select the organisation you intend to work in. All protected requests will be limited to this selection.</p><label>Active workplace<select value={selectedWorkspaceId} onChange={e=>selectWorkspace(e.target.value)}><option value="">Choose a workplace…</option>{workspaces.map(w=><option key={w.scope_id} value={w.scope_id}>{w.workspace_name} · {w.role}</option>)}</select></label><button type="button" onClick={()=>authClient.signOut()}>Sign out</button></section></div>;
 if(session?.user&&!workspaceAccess)return <div className="auth-page"><section className="login"><div className="mark">!</div><small>ACCESS CONTROL</small><h1>Workspace access pending.</h1><p>{workspaceMessage}</p><p className="note">Create your first workspace below, or ask an administrator to invite you to an existing one.</p><form onSubmit={createWorkspace}><label>Workspace name<input value={workspaceName} onChange={e=>setWorkspaceName(e.target.value)} minLength={2} maxLength={100} required placeholder="e.g. Acacia Business" /></label><button type="submit" disabled={workspaceBusy}>{workspaceBusy?"Creating workspace…":"Create workspace"}</button></form><button type="button" onClick={()=>authClient.signOut()}>Sign out</button></section></div>;
 if(isPending)return <div className="auth-page">Opening secure workspace…</div>;
 if(!session?.user)return <div className="auth-page"><form className="login" onSubmit={signIn}><div className="mark">{p.brand[0]}</div><small>{p.tag}</small><h1>{mode==="signin"?"Welcome back.":"Create your account."}</h1><p>{mode==="signin"?"Sign in to your "+p.brand+" workspace.":"Create an account to set up your workspace."}</p>{mode==="signup"&&<label>Full name<input value={fullName} onChange={e=>setFullName(e.target.value)} minLength={2} required autoComplete="name"/></label>}<label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required/></label>{error&&<div className="error">{error}</div>}<button disabled={busy}>{busy?(mode==="signin"?"Signing in…":"Creating account…"):(mode==="signin"?"Sign in securely":"Create account")}</button><button type="button" className="quiet" onClick={()=>{setMode(mode==="signin"?"signup":"signin");setError("");}}>{mode==="signin"?"New here? Create an account":"Already registered? Sign in"}</button><small className="note">Workspace access is managed by your administrator.</small></form></div>;
 return <div className="layout" style={{"--accent":p.accent,"--paper":p.bg} as CSSProperties}><aside><div className="identity"><b className="mark">{p.brand[0]}</b><strong>{p.brand}</strong></div><small className="tag">{p.tag}</small><nav>{p.nav.map(n=><button className={active===n?"selected":""} onClick={()=>setActive(n)} key={n}>{n}</button>)}</nav><div className="workspace-switcher"><label htmlFor="active-workspace">ACTIVE WORKSPACE</label><select id="active-workspace" value={selectedWorkspaceId} onChange={e=>selectWorkspace(e.target.value)} aria-label="Select active workspace">{workspaces.map(w=><option key={w.scope_id} value={w.scope_id}>{w.workspace_name} · {w.role}</option>)}</select></div><div className="connection"><i/> Secure workspace</div></aside><main><header><div><small>{p.tag} / WORKSPACE</small><h1>{active}</h1></div><div className="account"><span>{session.user.name||session.user.email}</span><button className="out" onClick={()=>authClient.signOut()}>Sign out</button></div></header><section className="intro"><div><small>OPERATIONS SNAPSHOT</small><h2>{p.headline}</h2><p>Purpose-built tools for the work your team handles every day.</p></div><span className="date">01 JAN 2027 · DEVELOPMENT</span></section><section className="metrics">{(overview?.metrics??p.metrics.map(m=>[m[0],"—",overviewStatus==="error"?"Live data unavailable":"Loading live data…"] as string[])).map(m=><article key={m[0]}><label>{m[0]}</label><strong>{m[1]}</strong><small>{m[2]}</small></article>)}</section><section className="quick-create"><div><p className="eyebrow">WORKSPACE SETUP</p><h3>Add an account</h3></div><form onSubmit={createRecord}><label>Account code<input name="code" required minLength={2} maxLength={30} placeholder="e.g. 1000"/></label><label>Account name<input name="name" required minLength={2} maxLength={160}/></label><label>Account type<select name="account_type" required><option value="">Choose type</option><option value="asset">Asset</option><option value="liability">Liability</option><option value="equity">Equity</option><option value="income">Income</option><option value="expense">Expense</option></select></label><button type="submit" disabled={createBusy}>{createBusy?"Saving…":"Save record"}</button>{createMessage&&<p className="form-feedback" role="status">{createMessage}</p>}</form></section><section className="quick-create"><div><p className="eyebrow">GENERAL LEDGER</p><h3>Create a balanced draft journal</h3></div><form onSubmit={createRecord}><input type="hidden" name="kind" value="journal"/><label>Accounting period<select name="period_id" required defaultValue=""><option value="" disabled>Choose open period</option>{(overview?.periods??[]).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label>Entry date<input name="entry_date" type="date" required/></label><label>Description<input name="description" required minLength={3} maxLength={240}/></label><label>Debit account<select name="debit_account_id" required defaultValue=""><option value="" disabled>Choose account</option>{(overview?.accounts??[]).map(a=><option key={a.id} value={a.id}>{a.code} · {a.name}</option>)}</select></label><label>Credit account<select name="credit_account_id" required defaultValue=""><option value="" disabled>Choose account</option>{(overview?.accounts??[]).map(a=><option key={a.id} value={a.id}>{a.code} · {a.name}</option>)}</select></label><label>Amount<input name="amount" type="number" min="0.01" step="0.01" required/></label><button type="submit" disabled={createBusy||!overview?.periods?.length||!overview?.accounts?.length}>{createBusy?"Saving…":"Save balanced draft"}</button>{createMessage&&<p className="form-feedback" role="status">{createMessage}</p>}</form></section><section className="work"><div className="work-head"><div><small>POSTING CONTROL</small><h3>Draft journals awaiting posting</h3></div><span>{overview?.draftJournals?.length??0} drafts</span></div><div className="scroll"><table><thead><tr><th>ENTRY</th><th>DESCRIPTION</th><th>DATE</th><th>ACTION</th></tr></thead><tbody>{(overview?.draftJournals??[]).map(j=><tr key={j.id}><td>{j.entry_number}</td><td>{j.description}</td><td>{j.entry_date}</td><td><button type="button" disabled={createBusy} onClick={()=>postJournal(j.id)}>Post balanced journal</button></td></tr>)}{(!overview?.draftJournals?.length)&&<tr><td colSpan={4}>No draft journals are waiting to be posted.</td></tr>}</tbody></table></div>{createMessage&&<p className="form-feedback" role="status">{createMessage}</p>}</section><section className="work"><div className="work-head"><div><small>FINANCIAL REPORTING</small><h3>Trial balance</h3></div></div><form onSubmit={loadTrialBalance}><label>Accounting period<select name="period_id" required defaultValue=""><option value="" disabled>Choose period</option>{(overview?.periods??[]).map(p=><option key={p.id} value={p.id}>{p.name} · {p.starts_on} to {p.ends_on}</option>)}</select></label><button type="submit" disabled={createBusy||!overview?.periods?.length}>Generate trial balance</button></form>{trialBalance&&<><p>{trialBalance.period.name} · {trialBalance.period.starts_on} to {trialBalance.period.ends_on}</p><div className="scroll"><table><thead><tr><th>CODE</th><th>ACCOUNT</th><th>TYPE</th><th>DEBIT (KES)</th><th>CREDIT (KES)</th></tr></thead><tbody>{trialBalance.accounts.map((r:any)=><tr key={r.id}><td>{r.code}</td><td>{r.name}</td><td>{r.account_type}</td><td>{Number(r.debit).toLocaleString("en-KE",{minimumFractionDigits:2})}</td><td>{Number(r.credit).toLocaleString("en-KE",{minimumFractionDigits:2})}</td></tr>)}</tbody></table></div><h3>Debits: KES {Number(trialBalance.totals.debit).toLocaleString("en-KE",{minimumFractionDigits:2})} · Credits: KES {Number(trialBalance.totals.credit).toLocaleString("en-KE",{minimumFractionDigits:2})}</h3><p>Difference: KES {Number(trialBalance.totals.difference).toLocaleString("en-KE",{minimumFractionDigits:2})}</p></>}</section><section className="work"><div className="work-head"><div><small>WORK QUEUE</small><h3>Recent activity</h3></div><span>{overviewStatus==="ready"?"Live workspace data":overviewStatus==="error"?"Live data unavailable":"Loading live data…"}</span></div><div className="scroll"><table><thead><tr><th>REFERENCE</th><th>DETAIL</th><th>VALUE / CONTEXT</th><th>STATUS</th></tr></thead><tbody>{(overview?.records??[]).map((r,i)=><tr key={r[0]}>{r.map((v,j)=><td key={j}>{j===3?<em className={"s s"+i}>{v}</em>:v}</td>)}</tr>)}{(!overview||overview.records.length===0)&&<tr><td colSpan={4}>{overviewStatus==="error"?"Unable to load live records.":overviewStatus==="loading"?"Loading records…":"No records have been created yet."}</td></tr>}</tbody></table></div></section><footer>{p.brand} · Development workspace · Live workspace data</footer></main></div>
}
