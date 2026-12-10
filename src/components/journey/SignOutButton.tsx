import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/journey.functions";

export function SignOutButton() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const run = useServerFn(signOut);
  const [pending, setPending] = useState(false);

  async function handleClick() {
    setPending(true);
    try {
      await run();
      queryClient.clear();
      await router.invalidate();
      await navigate({ to: "/welcome", viewTransition: true });
    } finally {
      setPending(false);
    }
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleClick}
      disabled={pending}
      aria-label="Sign out"
      className="h-11 min-w-11"
    >
      {pending ? <Loader2 className="animate-spin" /> : <LogOut />}
      <span className="hidden sm:inline">Sign out</span>
    </Button>
  );
}
