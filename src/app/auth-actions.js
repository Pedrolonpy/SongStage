'use server';

import { headers } from 'next/headers';
import { getAuth } from '@/lib/auth';
import { z } from 'zod';

const emailSchema = z.object({ email: z.string().trim().min(1, 'Ingresa un correo electrónico.').email('Ese correo no parece válido.') });
const codeSchema = z.object({ code: z.string().trim().regex(/^\d{6}$/, 'El código debe tener 6 dígitos.') });

export async function sendSignInEmail(rawEmail) {
  const parsed = emailSchema.safeParse({ email: rawEmail });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  try {
    // Sending the link also mints the code that travels in the same email, so this is the
    // only entry point; requesting a code directly would send nothing.
    await getAuth().api.signInMagicLink({
      // A dead link comes back to callbackURL with `?error=`; the home page opens the sign-in
      // dialog and says so.
      body: { email: parsed.data.email, callbackURL: '/' },
      headers: await headers(),
    });
    return { sent: true, email: parsed.data.email };
  } catch (error) {
    // The visitor is only told it failed; the log says why (an SMTP server that can't be reached,
    // refused credentials), without the address it was for.
    const cause = error?.cause?.message ? ` (${error.cause.message})` : '';
    console.error(`Sign-in email not sent: ${error?.code ? `${error.code} ` : ''}${error?.message ?? error}${cause}`);
    return { error: 'No se pudo enviar el correo. Inténtalo nuevamente en un momento.' };
  }
}

export async function verifySignInCode(email, rawCode) {
  const parsedEmail = emailSchema.safeParse({ email });
  const parsedCode = codeSchema.safeParse({ code: rawCode });
  if (!parsedEmail.success || !parsedCode.success) return { error: 'Revisa el código e inténtalo de nuevo.' };

  try {
    await getAuth().api.signInEmailOTP({
      body: { email: parsedEmail.data.email, otp: parsedCode.data.code },
      headers: await headers(),
    });
    return { ok: true };
  } catch {
    return { error: 'Ese código no funcionó. Puede haber expirado.' };
  }
}

export async function signOutEverywhere() {
  try {
    await getAuth().api.signOut({ headers: await headers() });
  } catch {
    // Already signed out.
  }
}
