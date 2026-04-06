import { supabase } from './supabase';

export async function sendInvitation({
  to,
  eventName,
  sessionId,
  duration,
  temporalWindow,
}: {
  to: string;
  eventName: string;
  sessionId: string;
  duration: string;
  temporalWindow: string;
}) {
  try {
    const { data, error } = await supabase.functions.invoke('send-invite', {
      body: {
        to,
        eventName,
        sessionId,
        duration,
        temporalWindow,
        origin: window.location.origin,
      },
    });

    if (error) {
      console.error("Edge Function Error:", error);
      return { success: false, error };
    }

    return { success: true, data };
  } catch (err: any) {
    console.error("Mailing Exception:", err);
    return { success: false, error: err };
  }
}
