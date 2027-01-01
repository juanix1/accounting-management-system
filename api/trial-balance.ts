import { neon } from "@neondatabase/serverless";
import { createRemoteJWKSet, jwtVerify } from "jose";
const jwksUrl=process.env.NEON_AUTH_JWKS_URL,issuer=process.env.NEON_AUTH_ISSUER,databaseUrl=process.env.DATABASE_URL;
const jwks=jwksUrl?createRemoteJWKSet(new URL(jwksUrl)):null;
export default async function handler(req:any,res:any){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="GET"){res.setHeader("Allow","GET");return res.status(405).json({error:"Method not allowed."});}
 const h=req.headers.authorization,token=typeof h==="string"&&h.startsWith("Bearer ")?h.slice(7):"";
 if(!token)return res.status(401).json({error:"Authentication required."});
 if(!jwks||!issuer||!databaseUrl)return res.status(503).json({error:"Service is not configured."});
 let userId:string;try{const v=await jwtVerify(token,jwks,{issuer});if(typeof v.payload.sub!=="string"||!v.payload.sub)throw 0;userId=v.payload.sub;}catch{return res.status(401).json({error:"Session is invalid or expired."});}
 const periodId=typeof req.query?.period_id==="string"?req.query.period_id:"";
 if(!/^[0-9a-f-]{36}$/i.test(periodId))return res.status(400).json({error:"Choose an accounting period."});
 try{
  const selectedWorkspaceId=typeof request.headers["x-workspace-id"]==="string"?request.headers["x-workspace-id"]:"";if(!selectedWorkspaceId)return res.status(400).json({error:"Select an active workspace."});
  const sql=neon(databaseUrl),m=await sql`SELECT organisation_id FROM public.memberships WHERE auth_user_id=${userId} AND organisation_id=${selectedWorkspaceId} LIMIT 2`;
  if(m.length!==1)return res.status(m.length?409:403).json({error:m.length?"Select an organisation before viewing reports.":"Organisation membership required."});
  const periods=await sql`SELECT id,name,starts_on::text,ends_on::text FROM public.accounting_periods WHERE id=${periodId} AND organisation_id=${m[0].organisation_id}`;
  if(!periods.length)return res.status(404).json({error:"Accounting period not found in this workspace."});
  const rows=await sql`SELECT a.id,a.code,a.name,a.account_type,COALESCE(SUM(CASE WHEN j.id IS NOT NULL THEN l.debit ELSE 0 END),0)::text AS debit,COALESCE(SUM(CASE WHEN j.id IS NOT NULL THEN l.credit ELSE 0 END),0)::text AS credit,(COALESCE(SUM(l.debit),0)-COALESCE(SUM(l.credit),0))::text AS net FROM public.accounts a LEFT JOIN public.journal_lines l ON l.account_id=a.id LEFT JOIN public.journal_entries j ON j.id=l.journal_entry_id AND j.organisation_id=a.organisation_id AND j.period_id=${periodId} AND j.status='posted' WHERE a.organisation_id=${m[0].organisation_id} AND a.is_active=true GROUP BY a.id,a.code,a.name,a.account_type ORDER BY a.code`;
  const totals=rows.reduce((v:any,r:any)=>({debit:v.debit+Number(r.debit),credit:v.credit+Number(r.credit)}),{debit:0,credit:0});
  return res.status(200).json({period:periods[0],accounts:rows,totals:{debit:totals.debit.toFixed(2),credit:totals.credit.toFixed(2),difference:(totals.debit-totals.credit).toFixed(2)}});
 }catch{return res.status(503).json({error:"Trial balance could not be generated. Please try again."});}
}