import { z } from "zod";

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Username must be at least 3 characters.")
  .max(24, "Username can be at most 24 characters.")
  .regex(/^[A-Za-z0-9 _.-]+$/, "Use letters, numbers, spaces, dots, dashes or underscores.");

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address.");

// 72 is bcrypt's input limit; longer passwords would be silently truncated.
export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(72, "Password can be at most 72 characters.");

export const signUpSchema = z.object({
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
});

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password.").max(72),
});

export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;

export type AuthResult = { ok: true; needsConfirmation?: boolean } | { ok: false; message: string };

/** Maps Supabase Auth error codes to player-facing copy without leaking internals. */
export function authErrorMessage(code: string | undefined): string {
  switch (code) {
    case "user_already_exists":
    case "email_exists":
      return "An account with this email already exists. Try logging in.";
    case "invalid_credentials":
      return "Email or password is incorrect.";
    case "weak_password":
      return "That password is too weak. Try a longer one.";
    case "email_address_invalid":
      return "Enter a valid email address.";
    case "email_not_confirmed":
      return "Confirm your email before logging in.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Too many attempts. Wait a moment and try again.";
    case "signup_disabled":
      return "Registration is currently closed.";
    default:
      return "Something went wrong. Please try again.";
  }
}

/** First validation message from a failed zod parse, for inline form errors. */
export function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Check the form and try again.";
}
