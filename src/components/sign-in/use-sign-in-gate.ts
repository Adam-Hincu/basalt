import { isSignedIn } from "@/account";
import { useRef, useState } from "react";

/**
 * Holds something back until there is an account. `run` does it right away when
 * signed in, or opens the sheet and does it after that. Give `sheet` to a
 * `SignInSheet`.
 */
export function useSignInGate() {
  const [isPresented, setIsPresented] = useState(false);
  const pending = useRef<(() => void) | null>(null);

  const run = (action: () => void) => {
    if (isSignedIn()) {
      action();
      return;
    }
    pending.current = action;
    setIsPresented(true);
  };

  return {
    run,
    sheet: {
      isPresented,
      onIsPresentedChange: (next: boolean) => {
        setIsPresented(next);
        if (!next) pending.current = null;
      },
      onSignedIn: () => {
        const action = pending.current;
        pending.current = null;
        setIsPresented(false);
        action?.();
      },
    },
  };
}
