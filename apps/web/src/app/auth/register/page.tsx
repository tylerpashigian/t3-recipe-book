"use client";

import { useForm } from "@tanstack/react-form";
import { useAuth } from "~/hooks/use-auth";
import type { RegistrationFormModel } from "~/models/user";

import toast from "react-hot-toast";
import Link from "next/link";
import { useRouter } from "next/navigation";

import WithNavBar from "~/components/navigation/with-navbar";
import { Button } from "@forked/ui/button";
import { ButtonLink } from "~/components/button-link";
import {
  Field,
  FieldLabel,
  FieldDescription,
  FieldError,
  FieldGroup,
} from "@forked/ui/field";
import { Input } from "@forked/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@forked/ui/card";

function Register() {
  const router = useRouter();

  const { register } = useAuth();
  const form = useForm<RegistrationFormModel>({
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
    onSubmit: async ({ value: { name, email, password } }) => {
      const result = await register({ name, email, password });
      if (result === "unavailable")
        return void toast.error(
          "Unable to complete registration. Try signing in to request another verification email.",
        );
      if (result === "invalid")
        return void toast.error(
          "Unable to register. Check your details and try again.",
        );
      toast.success(
        "If you’re creating a new account, check your inbox for a verification link. Try signing in to request another.",
      );
      router.push("/auth/login");
    },
  });

  return (
    <WithNavBar classes="bg-forked-neutral">
      <main className="mx-auto flex max-w-6xl items-center justify-center px-6 py-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex flex-col items-center text-center">
            <Link
              href="/"
              className="flex items-center gap-1 text-lg font-semibold"
            >
              <img src="/forked-logo.png" alt="Logo" className="h-8 w-8" />
              <span>Forked</span>
            </Link>
            <p className="text-forked-secondary-foreground mt-2">
              Create your account to start cooking
            </p>
          </div>
          <Card variant="raised">
            <CardHeader align="center">
              <CardTitle>Sign Up</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  void form.handleSubmit();
                }}
                className="flex flex-col gap-4"
              >
                <FieldGroup compact>
                  <form.Field
                    name="name"
                    validators={{
                      onChange: ({ value }) =>
                        value.includes("@")
                          ? "Choose a public name without an @ sign."
                          : undefined,
                    }}
                  >
                    {(field) => {
                      const invalid = field.state.meta.errors.length > 0;
                      return (
                        <Field data-invalid={invalid}>
                          <FieldLabel htmlFor="display-name">
                            Display name (optional)
                          </FieldLabel>
                          <Input
                            aria-invalid={invalid}
                            aria-describedby={
                              invalid
                                ? "name-help display-name-error"
                                : "name-help"
                            }
                            id="display-name"
                            autoComplete="nickname"
                            maxLength={60}
                            value={field.state.value}
                            onChange={(event) =>
                              field.handleChange(event.target.value)
                            }
                          />
                          <FieldDescription id="name-help">
                            Shown on your profile and recipes. Leave blank to
                            appear as Anonymous.
                          </FieldDescription>
                          {invalid && (
                            <FieldError id="display-name-error">
                              {field.state.meta.errors.join(", ")}
                            </FieldError>
                          )}
                        </Field>
                      );
                    }}
                  </form.Field>
                  <form.Field
                    name="email"
                    validators={{
                      onChange: ({ value }) =>
                        value === ""
                          ? "Please enter an email address"
                          : undefined,
                    }}
                  >
                    {(field) => {
                      const invalid = field.state.meta.errors.length > 0;
                      return (
                        <Field data-invalid={invalid}>
                          <FieldLabel htmlFor="email">Email</FieldLabel>

                          <Input
                            aria-invalid={invalid}
                            aria-describedby={
                              invalid ? "email-error" : undefined
                            }
                            id="email"
                            placeholder="Email"
                            required
                            type="email"
                            value={field.state.value}
                            onChange={(e) => field.handleChange(e.target.value)}
                          />

                          {invalid && (
                            <FieldError id="email-error">
                              {field.state.meta.errors.join(", ")}
                            </FieldError>
                          )}
                        </Field>
                      );
                    }}
                  </form.Field>

                  <form.Field
                    name="password"
                    validators={{
                      onChange: ({ value }) => {
                        if (!value) return "Password is required";
                        if (value.length < 8)
                          return "Password must be at least 8 characters";
                        return undefined;
                      },
                    }}
                  >
                    {(field) => {
                      const invalid = field.state.meta.errors.length > 0;
                      return (
                        <Field data-invalid={invalid}>
                          <FieldLabel htmlFor="password">Password</FieldLabel>

                          <Input
                            aria-invalid={invalid}
                            aria-describedby={
                              invalid ? "password-error" : undefined
                            }
                            id="password"
                            required
                            type="password"
                            placeholder="password"
                            value={field.state.value}
                            onChange={(e) => field.handleChange(e.target.value)}
                            onBlur={field.handleBlur}
                          />

                          {invalid && (
                            <FieldError id="password-error">
                              {field.state.meta.errors.join(", ")}
                            </FieldError>
                          )}
                        </Field>
                      );
                    }}
                  </form.Field>

                  <form.Field
                    name="confirmPassword"
                    validators={{
                      onChangeListenTo: ["password"],
                      onChange: ({ value, fieldApi }) => {
                        const password =
                          fieldApi.form.getFieldValue("password");
                        if (!value) return "Please confirm your password";
                        if (value !== password) return "Passwords do not match";
                        return undefined;
                      },
                    }}
                  >
                    {(field) => {
                      const invalid =
                        field.state.meta.isTouched &&
                        field.state.meta.errors.length > 0;
                      return (
                        <Field data-invalid={invalid}>
                          <FieldLabel htmlFor="confirmPassword">
                            Confirm Password
                          </FieldLabel>

                          <Input
                            aria-invalid={invalid}
                            aria-describedby={
                              invalid ? "confirmPassword-error" : undefined
                            }
                            id="confirmPassword"
                            required
                            type="password"
                            placeholder="password"
                            value={field.state.value}
                            onChange={(e) => field.handleChange(e.target.value)}
                            onBlur={field.handleBlur}
                          />

                          {invalid && (
                            <FieldError id="confirmPassword-error">
                              {field.state.meta.errors.join(", ")}
                            </FieldError>
                          )}
                        </Field>
                      );
                    }}
                  </form.Field>
                </FieldGroup>

                <form.Subscribe
                  selector={(state) =>
                    [
                      state.canSubmit,
                      state.isSubmitting,
                      state.isTouched,
                      state.isDirty,
                    ] as const
                  }
                >
                  {([canSubmit, isSubmitting, isTouched, isDirty]) => {
                    const isDisabled =
                      (!canSubmit || isSubmitting) && isTouched && isDirty;
                    return (
                      <div className="flex flex-col gap-2">
                        <Button
                          type="submit"
                          size={"full"}
                          disabled={
                            // Disable button if inputs are invalid while typing
                            isDisabled
                          }
                        >
                          Create
                        </Button>
                        <ButtonLink variant={"ghost"} href="/auth/login">
                          Have an account? Sign in
                        </ButtonLink>
                      </div>
                    );
                  }}
                </form.Subscribe>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>
    </WithNavBar>
  );
}

export default Register;
