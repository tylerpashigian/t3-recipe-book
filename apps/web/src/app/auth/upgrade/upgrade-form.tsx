import { UPGRADE_RESEND_COOLDOWN_MS } from "~/constants/auth";
import { useEffect, useState } from "react";
import { useForm } from "@tanstack/react-form";
import { SignOutButton } from "~/components/sign-out-button";
import { Button } from "@forked/ui/button";
import { Field, FieldLabel, FieldError } from "@forked/ui/field";
import { Input } from "@forked/ui/input";

function useResendCountdown(sentAt: string | null) {
  const deadline = sentAt ? Date.parse(sentAt) + UPGRADE_RESEND_COOLDOWN_MS : 0;
  const [now, setNow] = useState(() => Date.now());
  const seconds = Math.max(0, Math.ceil((deadline - now) / 1000));
  useEffect(() => {
    if (!seconds) return;
    const timer = setTimeout(() => setNow(Date.now()), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);
  return seconds;
}

type Props = {
  email: string;
  codeStep: boolean;
  sentAt: string | null;
  sending: boolean;
  onSubmit: (value: string) => Promise<void>;
  onResend: () => Promise<void>;
  onEdit: () => void;
};

export default function UpgradeForm({
  email,
  codeStep,
  sentAt,
  sending,
  onSubmit,
  onResend,
  onEdit,
}: Props) {
  const [message, setMessage] = useState("");
  const seconds = useResendCountdown(codeStep ? sentAt : null);
  const id = codeStep ? "code" : "email";
  async function run(action: () => Promise<void>) {
    setMessage("");
    try {
      await action();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Please try again.");
    }
  }
  const form = useForm({
    defaultValues: { entry: codeStep ? "" : email },
    onSubmit: ({ value }) => run(() => onSubmit(value.entry)),
  });
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!sending) void form.handleSubmit();
      }}
    >
      <p>
        We’re improving account security. Verify your email to continue using
        Forked. Your recipes, favorites and password will stay the same.
      </p>
      <Field data-invalid={!!message}>
        <FieldLabel htmlFor={id}>
          {codeStep
            ? `Enter the eight-digit code for ${email}`
            : "Email address for future sign-ins"}
        </FieldLabel>
        <form.Field name="entry">
          {(field) => (
            <Input
              id={id}
              aria-invalid={!!message}
              aria-describedby={message ? "upgrade-error" : undefined}
              required
              type={codeStep ? "text" : "email"}
              inputMode={codeStep ? "numeric" : "email"}
              autoComplete={codeStep ? "one-time-code" : "email"}
              pattern={codeStep ? "[0-9]{8}" : undefined}
              value={field.state.value}
              onChange={(e) => {
                setMessage("");
                field.handleChange(e.target.value);
              }}
            />
          )}
        </form.Field>
        {message && <FieldError id="upgrade-error">{message}</FieldError>}
      </Field>
      <form.Subscribe selector={(s) => s.isSubmitting}>
        {(submitting) => {
          const busy = sending || submitting;
          return (
            <>
              <Button disabled={busy} type="submit">
                {busy
                  ? "Please wait…"
                  : codeStep
                  ? "Verify and continue"
                  : "Send verification code"}
              </Button>
              {codeStep && (
                <>
                  <Button
                    variant="ghost"
                    type="button"
                    disabled={busy || seconds > 0}
                    onClick={() => void run(onResend)}
                  >
                    {seconds ? `Resend in ${seconds}s` : "Resend code"}
                  </Button>
                  <Button
                    variant="ghost"
                    type="button"
                    disabled={busy}
                    onClick={onEdit}
                  >
                    Change email
                  </Button>
                </>
              )}
              <SignOutButton destination="/auth/login" disabled={busy} />
            </>
          );
        }}
      </form.Subscribe>
    </form>
  );
}
