// Optional invitation email delivery for Fintrack.
//
// Deploy with the Supabase CLI after setting the secrets:
//   supabase secrets set RESEND_API_KEY=re_...
//   supabase secrets set INVITE_FROM="Fintrack <invites@your-domain.com>"
//   supabase functions deploy send-invitation
//
// Security:
//   * The caller must send a valid Supabase user access token.
//   * The function verifies, using the caller's own JWT and RLS, that a live
//     invitation exists for the requested space and email.
//   * The token embedded in the invitation URL must hash to the stored
//     token_hash, so this endpoint cannot be used to mail arbitrary links.
//   * RESEND_API_KEY never leaves the Edge Function runtime.

import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface InvitePayload {
  spaceId?: unknown;
  email?: unknown;
  inviteUrl?: unknown;
  spaceName?: unknown;
}

function json(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }
  if (request.method !== 'POST') {
    return json({ ok: false, error: 'Method not allowed.' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const resendKey = Deno.env.get('RESEND_API_KEY');
  const fromAddress = Deno.env.get('INVITE_FROM');

  if (!supabaseUrl || !anonKey) {
    return json({ ok: false, error: 'Server configuration is incomplete.' }, 500);
  }
  if (!resendKey || !fromAddress) {
    return json(
      {
        ok: false,
        error: 'Email delivery is not configured. Copy the invitation link instead.',
      },
      503,
    );
  }

  const authorization = request.headers.get('Authorization') ?? '';
  const accessToken = authorization.replace(/^Bearer\s+/i, '').trim();
  if (!accessToken) {
    return json({ ok: false, error: 'Sign in before sending an invitation.' }, 401);
  }

  let payload: InvitePayload;
  try {
    payload = (await request.json()) as InvitePayload;
  } catch {
    return json({ ok: false, error: 'Invalid request body.' }, 400);
  }

  const spaceId = typeof payload.spaceId === 'string' ? payload.spaceId : '';
  const email =
    typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const inviteUrl = typeof payload.inviteUrl === 'string' ? payload.inviteUrl : '';
  const spaceName =
    typeof payload.spaceName === 'string' && payload.spaceName.trim()
      ? payload.spaceName.trim().slice(0, 80)
      : 'a Fintrack shared space';

  if (!spaceId || !email || !inviteUrl) {
    return json({ ok: false, error: 'Missing invitation details.' }, 400);
  }

  const tokenMatch = /[a-f0-9]{64}/i.exec(decodeURIComponent(inviteUrl));
  if (!tokenMatch) {
    return json({ ok: false, error: 'The invitation link is invalid.' }, 400);
  }
  const tokenHash = await sha256Hex(tokenMatch[0].toLowerCase());

  const client = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userError } = await client.auth.getUser(accessToken);
  if (userError || !userData.user) {
    return json({ ok: false, error: 'Your session has expired. Sign in again.' }, 401);
  }

  const { data: invitation, error: invitationError } = await client
    .from('invitations')
    .select('id,invited_email,expires_at,accepted_at,revoked_at,token_hash')
    .eq('space_id', spaceId)
    .eq('invited_email', email)
    .eq('token_hash', tokenHash)
    .maybeSingle();

  if (invitationError) {
    return json({ ok: false, error: 'The invitation could not be verified.' }, 403);
  }
  if (
    !invitation ||
    invitation.accepted_at ||
    invitation.revoked_at ||
    new Date(invitation.expires_at).getTime() <= Date.now()
  ) {
    return json({ ok: false, error: 'This invitation is no longer active.' }, 409);
  }

  const safeSpace = escapeHtml(spaceName);
  const html = `
    <div style="font-family:Helvetica,Arial,sans-serif;background:#F6F2E8;padding:32px">
      <div style="max-width:520px;margin:0 auto;background:#FDFAF3;border:1px solid #DDD6C6;border-radius:18px;padding:28px">
        <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#6B7C58">Fintrack</p>
        <h1 style="margin:12px 0 0;font-family:Georgia,serif;font-size:26px;color:#2C4A3A">You are invited</h1>
        <p style="font-size:14px;line-height:22px;color:#4B5348">
          You have been invited to join <strong>${safeSpace}</strong> on Fintrack, a private
          finance ledger for two people.
        </p>
        <p style="font-size:14px;line-height:22px;color:#4B5348">
          Open the link below on an Android device with Fintrack installed. Sign in or create
          your account using <strong>${escapeHtml(email)}</strong>.
        </p>
        <p style="margin:24px 0">
          <a href="${escapeHtml(inviteUrl)}" style="background:#2C4A3A;color:#F7F4EA;padding:13px 22px;border-radius:10px;text-decoration:none;font-size:14px;display:inline-block">
            Accept invitation
          </a>
        </p>
        <p style="font-size:12px;line-height:19px;color:#6E7568">
          This invitation is single-use and expires automatically. If you were not expecting
          it, you can safely ignore this email.
        </p>
      </div>
    </div>
  `;

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromAddress,
      to: [email],
      subject: `Join ${spaceName} on Fintrack`,
      html,
    }),
  });

  if (!response.ok) {
    return json({ ok: false, error: 'The email provider rejected the message.' }, 502);
  }

  return json({ ok: true });
});
