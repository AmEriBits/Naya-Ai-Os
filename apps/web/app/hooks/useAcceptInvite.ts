import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { confirmPasswordReset, verifyPasswordResetCode } from "firebase/auth";
import { firebaseAuth } from "@/app/lib/firebase";

type InviteStatus = "checking" | "ready" | "saving" | "invalid";

export default function useAcceptInvite() {
  const router = useRouter();
  const [status, setStatus] = useState<InviteStatus>("checking");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [actionCode, setActionCode] = useState("");

  useEffect(() => {
    if (!firebaseAuth) {
      setError("Firebase Authentication is not configured for GoShop.");
      setStatus("invalid");
      return;
    }
    const code = new URLSearchParams(window.location.search).get("oobCode");
    if (!code) {
      setError(
        "This invitation link is invalid or expired. Ask your GoShop operator to send a new one.",
      );
      setStatus("invalid");
      return;
    }
    let active = true;
    verifyPasswordResetCode(firebaseAuth, code)
      .then((inviteEmail) => {
        if (!active) return;
        setActionCode(code);
        setEmail(inviteEmail);
        setStatus("ready");
      })
      .catch(() => {
        if (!active) return;
        setError(
          "This invitation link is invalid or expired. Ask your GoShop operator to send a new one.",
        );
        setStatus("invalid");
      });
    return () => {
      active = false;
    };
  }, []);

  async function setInvitePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!firebaseAuth || !actionCode) {
      setError(
        "This invitation link is invalid or expired. Ask your GoShop operator to send a new one.",
      );
      setStatus("invalid");
      return;
    }
    if (password.length < 8) {
      setError("Choose a password with at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setStatus("saving");
    setError("");
    try {
      await confirmPasswordReset(firebaseAuth, actionCode, password);
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : "Password could not be set.",
      );
      setStatus("ready");
      return;
    }

    router.replace("/login");
  }

  return {
    status,
    email,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    error,
    setInvitePassword,
  };
}
