import Link from "next/link";
import { createButtonLink } from "@forked/ui/button";

export const ButtonLink = createButtonLink((props, ref) => (
  <Link {...props} ref={ref} legacyBehavior={false} />
));
