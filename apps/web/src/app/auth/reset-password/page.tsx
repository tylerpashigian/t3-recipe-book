import PasswordRecovery from "../password-recovery";
export default async function ResetPassword({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return <PasswordRecovery token={typeof token === "string" ? token : ""} />;
}
