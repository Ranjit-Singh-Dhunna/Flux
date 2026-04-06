import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { to, eventName, sessionId, duration, temporalWindow, origin } = await req.json();
    const RESEND_API_KEY = Deno.env.get('VITE_RESEND_API_KEY'); // Note: For Edge functions, it's common to use the same naming or just 'RESEND_API_KEY'

    if (!RESEND_API_KEY) {
      throw new Error('VITE_RESEND_API_KEY is not configured in Supabase Secrets.');
    }

    const joinUrl = `${origin}/g/${sessionId}?event=${encodeURIComponent(eventName)}&duration=${encodeURIComponent(duration)}&window=${encodeURIComponent(temporalWindow)}`;

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: 'Flux <invites@resend.dev>',
        to: [to],
        subject: `[FLUX] Collective Focus Invitation: ${eventName}`,
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 40px; border: 1px solid #eee; border-radius: 12px; background: #fff;">
            <h1 style="font-size: 24px; color: #111; margin-bottom: 24px;">Collective Focus Invitation</h1>
            <p style="font-size: 16px; color: #555; line-height: 1.6; margin-bottom: 32px;">
              You have been invited to join the <strong>${eventName}</strong> synchronization matrix on Flux.
            </p>
            
            <div style="background: #fcfaf6; padding: 24px; border: 1px solid #ede7d5; border-radius: 8px; margin-bottom: 40px;">
              <div style="margin-bottom: 16px;">
                <span style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; color: #999; font-weight: 700;">Event Identity</span>
                <div style="font-size: 15px; font-weight: 600; color: #111;">${eventName}</div>
              </div>
              <div style="display: flex; gap: 24px;">
                <div style="flex: 1;">
                  <span style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; color: #999; font-weight: 700;">Duration</span>
                  <div style="font-size: 14px; font-weight: 500; color: #444;">${duration}</div>
                </div>
                <div style="flex: 1;">
                  <span style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; color: #999; font-weight: 700;">Window</span>
                  <div style="font-size: 14px; font-weight: 500; color: #444;">Next ${temporalWindow}</div>
                </div>
              </div>
            </div>
            
            <a href="${joinUrl}" style="display: inline-block; background: #3a5bc7; color: #fff; padding: 18px 36px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px; letter-spacing: 0.05em; transition: opacity 0.2s;">
              Join Synchronization Matrix →
            </a>
            
            <p style="font-size: 11px; color: #aaa; margin-top: 48px; padding-top: 24px; border-top: 1px solid #eee; text-align: center;">
              This is an automated synchronization dispatch from Flux. Configure your rhythmic boundaries seamlessly.
            </p>
          </div>
        `,
      }),
    });

    const data = await res.json();

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
