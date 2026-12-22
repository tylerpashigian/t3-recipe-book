import PasswordRecovery from "../password-recovery";

type ResetSearchParams = { token?: string | string[] };
type Props = { searchParams: Promise<ResetSearchParams> };

export default async function ResetPassword({ searchParams }: Props) {
  const { token } = await searchParams;
  return <PasswordRecovery token={typeof token === "string" ? token : ""} />;
}
