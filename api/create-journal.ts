import { neon } from "@neondatabase/serverless";
import { createRemoteJWKSet, jwtVerify } from "jose";
const jwksUrl=process.env.NEON_AUTH_JWKS_URL, issuer=process.env.NEON_AUTH_ISSUER, databaseUrl=process.env.DATABASE_URL;
const jwks=jwksUrl?createRemoteJWKSet(new URL(jwksUrl)):null;
const clean=(v:unknown,min=1,max=200)=>typeof v==="string"&&v.trim().length>=min&&v.trim().length<=max?v.trim():null;
export default async function handler(req:any,res:any){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="POST"){res.setHeader("Allow","POST");return res.status(405).json({error:"Method not allowed."});}
 const h=req.headers.authorization, token=typeof h==="string"&&h.startsWith("Bearer ")?h.slice(7):"";
 if(!token)return res.status(401).json({error:"Authentication required."});
 if(!jwks||!issuer||!databaseUrl)return res.status(503).json({error:"Service is not configured."});
 let userId:string;
 try{const v=await jwtVerify(token,jwks,{issuer});if(typeof v.payload.sub!=="string"||!v.payload.sub)throw new Error();userId=v.payload.sub;}catch{return res.status(401).json({error:"Session is invalid or expired."});}
 const body=req.body&&typeof req.body==="object"?req.body:{};
 try{
  const selectedWorkspaceId=typeof request.headers["x-workspace-id"]==="string"?request.headers["x-workspace-id"]:"";if(!selectedWorkspaceId)return res.status(400).json({error:"Select an active workspace."});
  const sql=neon(databaseUrl);
  const memberships=await sql`SELECT organisation_id AS scope_id, role FROM public.memberships WHERE auth_user_id=${userId} AND organisation_id=${selectedWorkspaceId} ORDER BY id LIMIT 2`;
  if(memberships.length!==1)return res.status(memberships.length?409:403).json({error:memberships.length?"Select a single organisation before creating journals.":"Workspace membership required."});
  if(!["owner","accountant","bookkeeper"].includes(memberships[0].role))return res.status(403).json({error:"Your workspace role cannot perform this operation."});
  const scopeId=memberships[0].scope_id;
  
  const periodId=clean(body.period_id,36,36),entryDate=clean(body.entry_date,10,10),description=clean(body.description,3,240),debitAccount=clean(body.debit_account_id,36,36),creditAccount=clean(body.credit_account_id,36,36),amount=Number(body.amount);
  if(!periodId||!entryDate||!/^\d{4}-\d{2}-\d{2}$/.test(entryDate)||!description||!debitAccount||!creditAccount||debitAccount===creditAccount||!Number.isFinite(amount)||amount<=0)return res.status(400).json({error:"Enter an open period, date, description, two different accounts and a positive amount."});
  const refs=await sql`SELECT (SELECT COUNT(*) FROM public.accounting_periods WHERE id=${periodId} AND organisation_id=${scopeId} AND status='open' AND ${entryDate}::date BETWEEN starts_on AND ends_on) AS period_ok,(SELECT COUNT(*) FROM public.accounts WHERE id IN (${debitAccount},${creditAccount}) AND organisation_id=${scopeId} AND is_active=true) AS accounts_ok`;
  if(Number(refs[0].period_ok)!==1||Number(refs[0].accounts_ok)!==2)return res.status(400).json({error:"The accounting period or accounts are not valid for this workspace and date."});
  const number="JE-"+Date.now().toString(36).toUpperCase()+"-"+crypto.randomUUID().slice(0,5).toUpperCase();
  const rows=await sql`WITH entry AS (INSERT INTO public.journal_entries(organisation_id,period_id,entry_number,entry_date,description,status) VALUES(${scopeId},${periodId},${number},${entryDate},${description},'draft') RETURNING id,entry_number), lines AS (INSERT INTO public.journal_lines(journal_entry_id,account_id,description,debit,credit) SELECT e.id,${debitAccount},${description},${amount},0 FROM entry e UNION ALL SELECT e.id,${creditAccount},${description},0,${amount} FROM entry e RETURNING id) SELECT id,entry_number FROM entry`;
  return res.status(201).json({journal:rows[0],debit:amount,credit:amount,status:"draft"});
 }catch(error){
  if(error&&typeof error==="object"&&"code" in error&&(error as any).code==="23505")return res.status(409).json({error:"A duplicate or conflicting record already exists."});
  return res.status(503).json({error:"The operation could not be completed. Please check the details and try again."});
 }
}
