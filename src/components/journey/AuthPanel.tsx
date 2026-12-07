import { useId, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Eye, EyeOff, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signInSchema, signUpSchema } from "@/lib/auth-schemas";
import { signIn, signUp } from "@/lib/journey.functions";
import { cn } from "@/lib/utils";

export type AuthMode = "register" | "login";

type Field = "username" | "email" | "password";
type FieldErrors = Partial<Record<Field, string>>;

const COPY: Record<AuthMode, { title: string; subtitle: string; submit: string }> = {
  register: {
    title: "Forge your Player ID",
    subtitle: "Join Forever Armory Eclipse — armory, talents, and warband in one place.",
    submit: "Begin the Journey",
  },
  login: {
    title: "Return to Azeroth",
    subtitle: "Pick up your heroes, Intelligence, and social pulse.",
    submit: "Log In",
  },
};

export function AuthPanel({
  mode,
  onModeChange,
}: {
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
}) {
  const router = useRouter();
  const navigate = useNavigate();
  const runSignUp = useServerFn(signUp);
  const runSignIn = useServerFn(signIn);

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const accountId = useId();

  const copy = COPY[mode];

  function edit(field: Field, setter: (value: string) => void) {
    return (e: ChangeEvent<HTMLInputElement>) => {
      setter(e.target.value);
      if (fieldErrors[field]) setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    };
  }

  function switchMode(next: AuthMode) {
    if (next === mode) return;
    setFieldErrors({});
    setFormError(null);
    setNotice(null);
    onModeChange(next);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setNotice(null);

    const parsed =
      mode === "register"
        ? signUpSchema.safeParse({ username, email, password })
        : signInSchema.safeParse({ email, password });

    if (!parsed.success) {
      const errors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as Field | undefined;
        if (key && !errors[key]) errors[key] = issue.message;
      }
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setPending(true);

    try {
      const result =
        mode === "register"
          ? await runSignUp({ data: { username, email, password } })
          : await runSignIn({ data: { email, password } });

      if (!result.ok) {
        setFormError(result.message);
        return;
      }
      if (result.needsConfirmation) {
        setNotice("Check your inbox to confirm your email, then log in.");
        onModeChange("login");
        return;
      }

      await router.invalidate();
      await navigate({ to: "/", viewTransition: true });
    } catch (error) {
      console.error("Auth request failed", error);
      setFormError("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="panel-ascended edge-lit auth-panel-ascended animate-fade-up w-full p-4 sm:p-7">
      <ModeToggle id={accountId} mode={mode} onChange={switchMode} disabled={pending} />

      <div id={`${accountId}-panel`} role="tabpanel" aria-labelledby={`${accountId}-${mode}`}>
        <div className="mt-5 sm:mt-6">
          <h1 className="text-xl font-bold leading-tight text-gold sm:text-[1.65rem]">
            {copy.title}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">{copy.subtitle}</p>
        </div>
        <form onSubmit={submit} noValidate className="mt-4 flex flex-col gap-3 sm:mt-5 sm:gap-4">
          {mode === "register" && (
            <FormField label="Username" error={fieldErrors.username}>
              {(props) => (
                <Input
                  {...props}
                  value={username}
                  onChange={edit("username", setUsername)}
                  autoComplete="nickname"
                  maxLength={24}
                  placeholder="Thrall"
                  className={inputClass}
                />
              )}
            </FormField>
          )}

          <FormField label="Email" error={fieldErrors.email}>
            {(props) => (
              <Input
                {...props}
                type="email"
                value={email}
                onChange={edit("email", setEmail)}
                autoComplete="email"
                inputMode="email"
                placeholder="hero@azeroth.com"
                className={inputClass}
              />
            )}
          </FormField>

          <FormField label="Password" error={fieldErrors.password}>
            {(props) => (
              <div className="relative">
                <Input
                  {...props}
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={edit("password", setPassword)}
                  autoComplete={mode === "register" ? "new-password" : "current-password"}
                  maxLength={72}
                  placeholder={mode === "register" ? "At least 8 characters" : "Your password"}
                  className={cn(inputClass, "pr-12")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-primary focus-visible:-outline-offset-2"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            )}
          </FormField>

          <div aria-live="polite" className="empty:hidden">
            {formError && (
              <p className="animate-fade-up rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {formError}
              </p>
            )}
            {notice && (
              <p className="animate-fade-up rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-xs text-foreground">
                {notice}
              </p>
            )}
          </div>

          <Button
            type="submit"
            variant="hero"
            size="lg"
            disabled={pending}
            className="mt-1 h-11 w-full"
          >
            {pending ? <Loader2 className="animate-spin" /> : null}
            {copy.submit}
          </Button>
        </form>
      </div>
    </div>
  );
}

const inputClass =
  "h-11 rounded-lg border-input bg-background/70 text-base shadow-inner transition-shadow focus-visible:ring-2 focus-visible:ring-ring/60 md:text-sm";

function ModeToggle({
  id,
  mode,
  onChange,
  disabled,
}: {
  id: string;
  mode: AuthMode;
  onChange: (mode: AuthMode) => void;
  disabled: boolean;
}) {
  return (
    <div
      role="tablist"
      aria-label="Account"
      className="relative grid grid-cols-2 rounded-xl border border-border/60 bg-background/60 p-1"
      onKeyDown={(event) => {
        if (disabled || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const next =
          event.key === "Home"
            ? "register"
            : event.key === "End"
              ? "login"
              : mode === "register"
                ? "login"
                : "register";
        onChange(next);
        document.getElementById(`${id}-${next}`)?.focus();
      }}
    >
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-lg border border-primary/35 bg-primary/14 transition-transform duration-300 ease-out",
          mode === "login" && "translate-x-full",
        )}
      />
      {(["register", "login"] as const).map((m) => (
        <button
          key={m}
          id={`${id}-${m}`}
          type="button"
          role="tab"
          aria-selected={mode === m}
          aria-controls={`${id}-panel`}
          tabIndex={mode === m ? 0 : -1}
          disabled={disabled}
          onClick={() => onChange(m)}
          className={cn(
            "pressable relative z-10 h-11 rounded-lg text-sm font-semibold",
            mode === m ? "text-primary" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {m === "register" ? "Register" : "Log In"}
        </button>
      ))}
    </div>
  );
}

function FormField({
  label,
  error,
  children,
}: {
  label: string;
  error: string | undefined;
  children: (props: {
    id: string;
    "aria-invalid": boolean;
    "aria-describedby": string | undefined;
  }) => ReactNode;
}) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="flex flex-col gap-1">
      <label
        htmlFor={id}
        className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
      >
        {label}
      </label>
      {children({ id, "aria-invalid": !!error, "aria-describedby": error ? errorId : undefined })}
      {error && (
        <p id={errorId} className="text-[11px] text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
