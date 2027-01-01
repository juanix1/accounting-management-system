import { neon } from "@neondatabase/serverless";
import { createRemoteJWKSet, jwtVerify } from "jose";
const jwksUrl=process.env.NEON_AUTH_JWKS_URL,issuer=process.env.NEON_AUTH_ISSUER,databaseUrl=process.env.DATABASE_URL;
const jwks=jwksUrl?createRemoteJWKSet(new URL(jwksUrl)):null;
export default async function handler(req:any,res:any){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="POST"){res.setHeader("Allow","POST");return res.status(405).json({error:"Method not allowed."});}
 const h=req.headers.authorization,token=typeof h==="string"&&h.startsWith("Bearer ")?h.slice(7):"";
 if(!token)return res.status(401).json({error:"Authentication required."});
 if(!jwks||!issuer||!databaseUrl)return res.status(503).json({error:"Service is not configured."});
 let userId:string;try{const v=await jwtVerify(token,jwks,{issuer});if(typeof v.payload.sub!=="string"||!v.payload.sub)throw 0;userId=v.payload.sub;}catch{return res.status(401).json({error:"Session is invalid or expired."});}
 const id=typeof req.body?.journal_id==="string"?req.body.journal_id:"";
 if(!/^[0-9a-f-]{36}$/i.test(id))return res.status(400).json({error:"Choose a valid journal entry."});
 try{
  const selectedWorkspaceId=typeof request.headers["x-workspace-id"]==="string"?request.headers["x-workspace-id"]:"";if(!selectedWorkspaceId)return res.status(400).json({error:"Select an active workspace."});
  const sql=neon(databaseUrl),m=await sql`SELECT organisation_id,role FROM public.memberships WHERE auth_user_id=${userId} AND organisation_id=${selectedWorkspaceId} LIMIT 2`;
  if(m.length!==1)return res.status(m.length?409:403).json({error:m.length?"Select an organisation before posting.":"Organisation membership required."});
  if(!["owner","accountant","approver"].includes(m[0].role))return res.status(403).json({error:"Your role cannot post journal entries."});
  const rows=await sql`WITH target AS (SELECT j.id,j.period_id,j.status,p.status AS period_status FROM public.journal_entries j JOIN public.accounting_periods p ON p.id=j.period_id WHERE j.id=${id} AND j.organisation_id=${m[0].organisation_id} FOR UPDATE OF j,p), totals AS (SELECT COUNT(l.id) AS line_count,COALESCE(SUM(l.debit),0) AS debits,COALESCE(SUM(l.credit),0) AS credits FROM public.journal_lines l JOIN target t ON t.id=l.journal_entry_id), posted AS (UPDATE public.journal_entries j SET status='posted',posted_by=${userId},posted_at=now() FROM target t,totals x WHERE j.id=t.id AND t.status='draft' AND t.period_status='open' AND x.line_count>=2 AND x.debits>0 AND x.debits=x.credits RETURNING j.id,j.entry_number,j.status,j.posted_at) SELECT * FROM posted`;
  if(!rows.length){const check=await sql`SELECT j.status,p.status AS period_status,COALESCE(SUM(l.debit),0) AS debits,COALESCE(SUM(l.credit),0) AS credits,COUNT(l.id) AS line_count FROM public.journal_entries j JOIN public.accounting_periods p ON p.id=j.period_id LEFT JOIN public.journal_lines l ON l.journal_entry_id=j.id WHERE j.id=${id} AND j.organisation_id=${m[0].organisation_id} GROUP BY j.id,p.status`;if(!check.length)return res.status(404).json({error:"Journal entry not found in this organisation."});const x=check[0];if(x.status!=="draft")return res.status(409).json({error:"Only draft journals can be posted."});if(x.period_status!=="open")return res.status(409).json({error:"The accounting period is not open."});return res.status(400).json({error:"The journal must contain at least two balanced lines before posting."});}
  return res.status(200).json({journal:rows[0]});
 }catch{return res.status(503).json({error:"Journal posting could not be completed. Please try again."});}
}