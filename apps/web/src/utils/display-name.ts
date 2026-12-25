// Apply this at the public API boundary as well as when rendering a name.
export function publicNamePart(value?: string | null) {
  const trimmed = value?.trim();
  return trimmed && !trimmed.includes("@") ? trimmed : null;
}

export function getDisplayName(
  user?: {
    name?: string | null;
    username?: string | null;
  } | null,
) {
  return (
    publicNamePart(user?.name) ?? publicNamePart(user?.username) ?? "Anonymous"
  );
}
