"use client";

import { authClient } from "~/lib/auth-client";

import toast from "react-hot-toast";
import Link from "next/link";
import { useRouter } from "next/navigation";

import WithNavBar from "~/components/navigation/with-navbar";
import { Button } from "@forked/ui/button";
import { ButtonLink } from "~/components/button-link";
import { Input } from "@forked/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@forked/ui/card";
import { useForm } from "@tanstack/react-form";
import { AuthFormModel } from "~/models/user";

function Register() {
  const router = useRouter();

  const form = useForm<AuthFormModel>({
    defaultValues: {
      username: "",
      password: "",
      confirmPassword: "",
    },
    onSubmit: ({ value }) => {
      return handleSubmit(value);
    },
  });

  const handleSubmit = async ({ username: email, password }: AuthFormModel) => {
    const { error } = await authClient.signUp.email({
      email,
      name: email.split("@")[0]!,
      password,
      callbackURL: "/auth/verified",
    });
    if (error && error.status >= 500)
      return void toast.error(
        "Unable to complete registration. Try signing in to request another verification email.",
      );
    if (error)
      return void toast.error(
        "Unable to register. Check your details and try again.",
      );
    toast.success("Check your email for a verification link.");
    router.push("/auth/login");
  };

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
                <form.Field
                  name="username"
                  validators={{
                    onChange: ({ value }) =>
                      value === ""
                        ? "Please enter an email address"
                        : undefined,
                  }}
                >
                  {(field) => (
                    <div>
                      <label
                        className="mb-1 block text-sm font-bold text-gray-700"
                        htmlFor="username"
                      >
                        Email
                      </label>
                      <div className="mt-2">
                        <Input
                          id="username"
                          placeholder="Email"
                          required
                          type="email"
                          value={field.state.value}
                          onChange={(e) => field.handleChange(e.target.value)}
                        />
                      </div>
                      {field.state.meta.errors.length ? (
                        <p className="mt-1 text-sm text-red-600">
                          {field.state.meta.errors.join(", ")}
                        </p>
                      ) : null}
                    </div>
                  )}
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
                  {(field) => (
                    <div>
                      <label
                        className="mb-1 block text-sm font-bold text-gray-700"
                        htmlFor="password"
                      >
                        Password
                      </label>
                      <div className="mt-2">
                        <Input
                          id="password"
                          required
                          type="password"
                          placeholder="password"
                          value={field.state.value}
                          onChange={(e) => field.handleChange(e.target.value)}
                          onBlur={field.handleBlur}
                        />
                      </div>
                      {field.state.meta.errors.length ? (
                        <p className="pt-2 text-red-500">
                          {field.state.meta.errors.join(", ")}
                        </p>
                      ) : null}
                    </div>
                  )}
                </form.Field>

                <form.Field
                  name="confirmPassword"
                  validators={{
                    onChangeListenTo: ["password"],
                    onChange: ({ value, fieldApi }) => {
                      const password = fieldApi.form.getFieldValue("password");
                      if (!value) return "Please confirm your password";
                      if (value !== password) return "Passwords do not match";
                      return undefined;
                    },
                  }}
                >
                  {(field) => (
                    <div>
                      <label
                        className="mb-1 block text-sm font-bold text-gray-700"
                        htmlFor="confirm-password"
                      >
                        Confirm Password
                      </label>
                      <div className="mt-2">
                        <Input
                          id="confirmPassword"
                          required
                          type="password"
                          placeholder="password"
                          value={field.state.value}
                          onChange={(e) => field.handleChange(e.target.value)}
                          onBlur={field.handleBlur}
                        />
                      </div>
                      {field.state.meta.errors.length &&
                      field._getMeta()?.isTouched ? (
                        <p className="pt-2 text-red-500">
                          {field.state.meta.errors.join(", ")}
                        </p>
                      ) : null}
                    </div>
                  )}
                </form.Field>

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
                      <div className="mt-2 flex flex-col gap-4">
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
