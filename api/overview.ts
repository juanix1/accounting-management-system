import { neon } from "@neondatabase/serverless";
import { createRemoteJWKSet, jwtVerify } from "jose";

const jwksUrl = process.env.NEON_AUTH_JWKS_URL;
const issuer = process.env.NEON_AUTH_ISSUER;
const databaseUrl = process.env.DATABASE_URL;
const jwks = jwksUrl ? createRemoteJWKSet(new URL(jwksUrl)) : null;

export default async function handler(request: any, response: any) {
  response.setHeader("Cache-Control", "no-store");
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    return response.status(405).json({ error: "Method not allowed." });
  }
  const authorization = request.headers.authorization;
  const token = typeof authorization === "string" && authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) return response.status(401).json({ error: "Authentication required." });
  if (!jwks || !issuer || !databaseUrl) return response.status(503).json({ error: "Overview is not configured." });
  let userId: string;
  try {
    const verified = await jwtVerify(token, jwks, { issuer });
    if (typeof verified.payload.sub !== "string" || !verified.payload.sub) return response.status(401).json({ error: "Invalid session identity." });
    userId = verified.payload.sub;
  } catch {
    return response.status(401).json({ error: "Session is invalid or expired." });
  }
  const selectedWorkspaceId = typeof request.headers["x-workspace-id"] === "string" ? request.headers["x-workspace-id"] : "";
  if (!selectedWorkspaceId) return response.status(400).json({ error: "Select an active workspace." });
  try {
    const sql = neon(databaseUrl);
    const memberships = await sql`SELECT organisation_id AS scope_id FROM public.memberships WHERE auth_user_id = ${userId} AND organisation_id = ${selectedWorkspaceId} LIMIT 2`;
    if (memberships.length !== 1) return response.status(403).json({ error: "The selected workspace is not available to this account." });
    const scopeId = memberships[0].scope_id;
    const [accounts, journals, recent] = await Promise.all([
      sql`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE is_active)::int AS active FROM public.accounts WHERE organisation_id = ${scopeId}`,
      sql`SELECT COUNT(*) FILTER (WHERE status = 'draft')::int AS drafts, COUNT(*) FILTER (WHERE status = 'posted')::int AS posted FROM public.journal_entries WHERE organisation_id = ${scopeId}`,
      sql`SELECT id, entry_number, description, entry_date, status FROM public.journal_entries WHERE organisation_id = ${scopeId} ORDER BY entry_date DESC, entry_number DESC LIMIT 6`
    ]);
        const options = await Promise.all([
      sql`SELECT id, name, starts_on, ends_on FROM public.accounting_periods WHERE organisation_id = ${scopeId} AND status = 'open' ORDER BY starts_on DESC LIMIT 50`,
      sql`SELECT id, code, name, account_type FROM public.accounts WHERE organisation_id = ${scopeId} AND is_active = true ORDER BY code LIMIT 300`
    ]);
    return response.status(200).json({ metrics: [["Active accounts", String(accounts[0].active), accounts[0].total+" in chart of accounts"], ["Draft journals", String(journals[0].drafts), "Awaiting review or posting"], ["Posted journals", String(journals[0].posted), "Recorded in the ledger"]], records: recent.map((r:any)=>[r.entry_number, r.description, new Date(r.entry_date).toLocaleDateString("en-KE"), r.status]) , periods: options[0], accounts: options[1], draftJournals: recent.filter((r:any)=>r.status==='draft').map((r:any)=>({id:r.id,entry_number:r.entry_number,description:r.description,entry_date:new Date(r.entry_date).toLocaleDateString('en-KE')}))});
  } catch {
    return response.status(503).json({ error: "Workspace overview could not be loaded." });
  }
}
