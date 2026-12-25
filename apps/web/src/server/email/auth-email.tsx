import React from "react";
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Text,
} from "react-email";

export type AuthMessage =
  | { kind: "upgrade"; code: string }
  | { kind: "verify" | "reset"; url: string };

export const subjects = {
  upgrade: "Your Forked account upgrade code",
  verify: "Verify your Forked email address",
  reset: "Reset your Forked password",
};

// Inline Forked’s herb-primary token for email clients without CSS variables.
const herb = "#2c543f";

export function AuthEmail(message: AuthMessage) {
  const title = subjects[message.kind];
  return (
    <Html lang="en">
      <Head />
      <Preview>{title}</Preview>
      <Body
        style={{
          backgroundColor: "#f8f5ed",
          color: "#1e2f26",
          fontFamily: "Arial, sans-serif",
          padding: "32px 12px",
        }}
      >
        <Container
          style={{
            backgroundColor: "#fff",
            padding: "32px",
            borderRadius: "16px",
            maxWidth: "480px",
          }}
        >
          <Text style={{ color: herb, fontSize: "22px", fontWeight: 700 }}>
            Forked
          </Text>
          <Heading
            style={{
              fontFamily: "Georgia, serif",
              color: herb,
              fontSize: "24px",
              lineHeight: "30px",
            }}
          >
            {title}
          </Heading>
          {message.kind === "upgrade" ? (
            <>
              <Text>
                Enter this code in the browser where you started your upgrade.
                Your recipes, favorites and password will stay the same.
              </Text>
              <Text
                style={{
                  color: herb,
                  lineHeight: "38px",
                  fontSize: "30px",
                  letterSpacing: "5px",
                  fontWeight: 700,
                }}
              >
                {message.code}
              </Text>
              <Text>
                Only the latest code works. It expires when your 15-minute
                upgrade session ends. Never share this code.
              </Text>
            </>
          ) : (
            <>
              <Text>
                {message.kind === "verify"
                  ? "Confirm this address to sign in to Forked."
                  : "Choose a new password to regain access to your recipes. This will sign you out on other devices."}{" "}
                This link expires in one hour.
              </Text>
              <Button
                href={message.url}
                style={{
                  backgroundColor: herb,
                  color: "#fdfdfb",
                  padding: "14px 22px",
                  borderRadius: "8px",
                  fontWeight: 700,
                }}
              >
                {message.kind === "verify" ? "Verify email" : "Reset password"}
              </Button>
              <Text style={{ wordBreak: "break-all" }}>
                Or copy this link into your browser:
                <br />
                {message.url}
              </Text>
            </>
          )}
          <Text
            style={{ fontSize: "13px", color: "#4d6057", marginTop: "28px" }}
          >
            If you didn’t request this email, you can safely ignore it.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
