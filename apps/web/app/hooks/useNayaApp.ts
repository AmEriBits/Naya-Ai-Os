import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { ChangeEvent, FormEvent } from "react";
import {
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  verifyPasswordResetCode,
} from "firebase/auth";
import type { User as FirebaseUser } from "firebase/auth";
import { apiConfigured, apiRequest } from "@/app/lib/api";
import {
  firebaseAuth,
  firebaseConfigurationError,
  firebaseConfigured,
} from "@/app/lib/firebase";
import type {
  AdminAccount,
  OrderPaymentMethod,
  Quote,
  ShoppingRequest,
} from "@/app/lib/workspace-types";
import {
  localPreviewKey,
  localSession,
  readLocalStore,
  writeLocalStore,
} from "@/app/types";
import type {
  AppSession,
  BasketChange,
  BasketItem,
  ParsedItem,
  Role,
} from "@/app/types";
import type { SignupDraft } from "@/app/types/onboarding";

const SIGNUP_DRAFT_KEY = "goshop-firebase-signup-draft";
const SIGNUP_NOTICE_KEY = "goshop-firebase-signup-notice";

function firebaseErrorMessage(error: unknown) {
  const code =
    typeof error === "object" && error && "code" in error
      ? String(error.code)
      : "";
  const messages: Record<string, string> = {
    "auth/invalid-credential":
      "The email or password was not recognized. If you haven’t registered, create a household or vendor account.",
    "auth/user-not-found": "No GoShop account was found for that email.",
    "auth/wrong-password":
      "That email and password combination was not recognized.",
    "auth/email-already-in-use":
      "An account already exists for this email. Sign in instead.",
    "auth/weak-password":
      "Choose a stronger password with at least 8 characters.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/popup-closed-by-user":
      "Google sign-in was closed before it finished.",
    "auth/unauthorized-domain":
      "This domain is not authorized in Firebase Authentication settings.",
    "auth/operation-not-allowed":
      "This sign-in method is not enabled in Firebase Authentication.",
  };
  return (
    messages[code] ??
    (error instanceof Error
      ? error.message
      : "Authentication could not be completed.")
  );
}

function signupDraftFor(user: FirebaseUser) {
  try {
    const saved = localStorage.getItem(SIGNUP_DRAFT_KEY);
    if (!saved) return undefined;
    const parsed = JSON.parse(saved) as {
      email?: string;
      onboarding?: Record<string, unknown>;
    };
    return parsed.email?.toLowerCase() === user.email?.toLowerCase()
      ? parsed.onboarding
      : undefined;
  } catch {
    return undefined;
  }
}

function emailVerificationSettings() {
  return {
    url: `${window.location.origin}/login`,
    handleCodeInApp: false,
  };
}

function toAppSession(user: FirebaseUser, profileId = user.uid): AppSession {
  const onboarding = signupDraftFor(user);
  return {
    user: {
      id: profileId,
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL,
      user_metadata: {
        full_name: user.displayName ?? "",
        ...(onboarding ? { onboarding } : {}),
      },
    },
  };
}

export default function useNayaApp() {
  const router = useRouter();
  const pathname = usePathname();
  const localMode = false;
  const [session, setSession] = useState<AppSession | null>(null);
  const [role, setRole] = useState<Role>("household");
  const [tab, setTabState] = useState(() => {
    if (typeof window === "undefined") return "Overview";
    return new URLSearchParams(window.location.search).get("tab") || "Overview";
  });
  const [loading, setLoading] = useState(true);
  const [workspaceEntryLoading, setWorkspaceEntryLoading] = useState(false);
  const [requests, setRequests] = useState<ShoppingRequest[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [vendorName, setVendorName] = useState("");
  const [setupState, setSetupState] = useState<
    "ready" | "no-household" | "no-vendor" | "pending-vendor" | "admin-denied"
  >("ready");
  const [orders, setOrders] = useState<Record<string, any>[]>([]);
  const [adminVendors, setAdminVendors] = useState<Record<string, any>[]>([]);
  const [adminDisputes, setAdminDisputes] = useState<Record<string, any>[]>([]);
  const [adminAccounts, setAdminAccounts] = useState<AdminAccount[]>([]);
  const [adminAccountsNextPageToken, setAdminAccountsNextPageToken] = useState<
    string | null
  >(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [hasHousehold, setHasHousehold] = useState(false);
  const [hasVendorProfile, setHasVendorProfile] = useState(false);
  const [error, setError] = useState("");
  const [feedbackToast, setFeedbackToast] = useState("");
  const [busy, setBusy] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [listText, setListText] = useState("");
  const [parsedItems, setParsedItems] = useState<ParsedItem[]>([]);
  const [aiMessage, setAiMessage] = useState("");
  const [budget, setBudget] = useState("");
  const [selectedRequest, setSelectedRequest] =
    useState<ShoppingRequest | null>(null);
  const [quoteLinePrices, setQuoteLinePrices] = useState<
    Record<string, string>
  >({});
  const [quoteUnavailable, setQuoteUnavailable] = useState<
    Record<string, boolean>
  >({});
  const [quoteEta, setQuoteEta] = useState("");
  const [quoteMessage, setQuoteMessage] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [signInRole, setSignInRole] = useState<"household" | "vendor">(
    "household",
  );
  const [signInBusinessName, setSignInBusinessName] = useState("");
  const [signupNotice, setSignupNotice] = useState("");
  const [passwordRecovery, setPasswordRecovery] = useState(false);
  const [passwordResetCode, setPasswordResetCode] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [vendorContactName, setVendorContactName] = useState("");
  const [vendorPhone, setVendorPhone] = useState("");
  const [vendorCategory, setVendorCategory] = useState("");
  const [serviceArea, setServiceArea] = useState("");
  const [activeHouseholdName, setActiveHouseholdName] = useState("");
  const [householdName, setHouseholdName] = useState("");
  const [address, setAddress] = useState("");
  const [householdServiceArea, setHouseholdServiceArea] = useState("");
  const [familySize, setFamilySize] = useState("4");
  const [signupRole, setSignupRole] =
    useState<SignupDraft["role"]>("household");
  const listUploadRef = useRef<HTMLInputElement>(null);
  const appliedSignupDraft = useRef<string | null>(null);
  const signupInProgress = useRef(false);
  const loginWorkspaceIntent = useRef<{
    role: Role;
    businessName: string;
  } | null>(null);

  useEffect(() => {
    if (!feedbackToast) return;
    const timeout = window.setTimeout(() => setFeedbackToast(""), 4200);
    return () => window.clearTimeout(timeout);
  }, [feedbackToast]);

  useEffect(() => {
    const notice = sessionStorage.getItem(SIGNUP_NOTICE_KEY);
    if (!notice) return;
    sessionStorage.removeItem(SIGNUP_NOTICE_KEY);
    setSignupNotice(notice);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const mode = params.get("mode");
    const code = params.get("oobCode");
    if (mode !== "resetPassword" || !code || !firebaseAuth) return;
    setBusy(true);
    verifyPasswordResetCode(firebaseAuth, code)
      .then(() => {
        setPasswordResetCode(code);
        setPasswordRecovery(true);
        setError("");
      })
      .catch((error: unknown) => {
        setError(firebaseErrorMessage(error));
        setPasswordRecovery(false);
      })
      .finally(() => setBusy(false));
  }, []);

  function goTo(path: string) {
    router.push(path);
  }

  const setTab = useCallback(
    (nextTab: string) => {
      setTabState(nextTab);
      if (pathname.startsWith("/app/")) {
        router.push(`${pathname}?tab=${encodeURIComponent(nextTab)}`, {
          scroll: false,
        });
      }
    },
    [pathname, router],
  );

  useEffect(() => {
    const syncTabFromUrl = () => {
      const nextTab = new URLSearchParams(window.location.search).get("tab");
      setTabState(nextTab || "Overview");
    };
    window.addEventListener("popstate", syncTabFromUrl);
    return () => window.removeEventListener("popstate", syncTabFromUrl);
  }, []);

  function startSignup(nextRole: SignupDraft["role"] = "household") {
    setSignupRole(nextRole);
    goTo("/signup");
  }

  useEffect(() => {
    // Clear any preview flag saved by earlier app versions.
    localStorage.removeItem(localPreviewKey);
  }, []);

  useEffect(() => {
    if (pathname.endsWith("/vendor")) setRole("vendor");
    else if (pathname.endsWith("/admin")) setRole("admin");
    else if (pathname.includes("/app/") || pathname === "/")
      setRole("household");
  }, [pathname]);

  const loadWorkspace = useCallback(
    async (activeSession: AppSession, roleOverride?: Role) => {
      const activeRole = roleOverride ?? role;
      if (!apiConfigured) {
        if (!localMode) return;
        setLoading(true);
        setError("");
        const db = readLocalStore();
        setHasHousehold(Boolean(db.household));
        setActiveHouseholdName(db.household?.name ?? "");
        const localVendor =
          db.vendors.find((item) => item.user_id === activeSession.user.id) ??
          (activeRole === "vendor" ? db.vendors[0] : undefined);
        setHasVendorProfile(Boolean(localVendor));
        if (activeRole === "household") {
          setSetupState(db.household ? "ready" : "no-household");
          setRequests(db.requests);
          setQuotes(db.quotes.filter((quote) => quote.status === "submitted"));
          setOrders(db.orders);
        } else if (activeRole === "vendor") {
          const vendor = localVendor;
          setVendorName(vendor?.business_name ?? "");
          if (!vendor) setSetupState("no-vendor");
          else if (vendor.verification_status !== "verified")
            setSetupState("pending-vendor");
          else {
            setSetupState("ready");
            setRequests(
              db.requests.filter((request) =>
                ["published", "quoted"].includes(request.status),
              ),
            );
            setQuotes([]);
            setOrders(
              db.orders.filter((order) => order.agent_id === vendor.agent_id),
            );
          }
        } else {
          setIsAdmin(true);
          setSetupState("ready");
          setOrders(db.orders);
          setAdminVendors(db.vendors);
          setAdminDisputes(
            db.disputes.filter((item) =>
              ["open", "under_review"].includes(item.status),
            ),
          );
        }
        setLoading(false);
        return;
      }
      setLoading(true);
      setError("");
      try {
        const workspace = await apiRequest<{
          profileId: string;
          isAdmin: boolean;
          households: { households?: { name?: string } | null }[];
          agent: {
            business_name?: string;
            verification_status?: string;
          } | null;
          requests: ShoppingRequest[];
          quotes: Quote[];
          orders: Record<string, any>[];
          vendors: Record<string, any>[];
          disputes: Record<string, any>[];
        }>(`/v1/me/workspace?type=${activeRole}`);
        const household = workspace.households?.[0]?.households ?? null;
        const agent = workspace.agent;
        setActiveHouseholdName(household?.name ?? "");
        setHasHousehold(Boolean(household));
        setHasVendorProfile(Boolean(agent));
        setVendorName(agent?.business_name ?? "");
        setIsAdmin(workspace.isAdmin);
        if (activeRole === "admin" && workspace.isAdmin) {
          const accountPage = await apiRequest<{
            users: AdminAccount[];
            nextPageToken: string | null;
          }>("/v1/admin/accounts");
          setAdminAccounts(accountPage.users ?? []);
          setAdminAccountsNextPageToken(accountPage.nextPageToken ?? null);
        } else if (!workspace.isAdmin) {
          setAdminAccounts([]);
          setAdminAccountsNextPageToken(null);
        }

        if (appliedSignupDraft.current !== activeSession.user.id) {
          const draft = activeSession.user.user_metadata?.onboarding;
          if (draft && typeof draft === "object") {
            setHouseholdName(
              typeof draft.householdName === "string"
                ? draft.householdName
                : "",
            );
            setAddress(typeof draft.address === "string" ? draft.address : "");
            setHouseholdServiceArea(
              typeof draft.serviceArea === "string" &&
                draft.role === "household"
                ? draft.serviceArea
                : "",
            );
            setFamilySize(
              typeof draft.familySize === "string" ? draft.familySize : "4",
            );
            setBusinessName(
              typeof draft.businessName === "string" ? draft.businessName : "",
            );
            setVendorContactName(
              typeof draft.contactName === "string" ? draft.contactName : "",
            );
            setVendorPhone(typeof draft.phone === "string" ? draft.phone : "");
            setVendorCategory(
              typeof draft.category === "string" ? draft.category : "",
            );
            setServiceArea(
              typeof draft.serviceArea === "string" && draft.role === "vendor"
                ? draft.serviceArea
                : "",
            );
          }
          appliedSignupDraft.current = activeSession.user.id;
        }

        if (
          pathname === "/login" ||
          pathname === "/signup" ||
          pathname === "/admin/login"
        ) {
          const metadataRole =
            activeSession.user.user_metadata?.onboarding?.role;
          const nextRole: Role = workspace.isAdmin
            ? "admin"
            : roleOverride
              ? roleOverride
              : household
                ? "household"
                : agent
                  ? "vendor"
                  : metadataRole === "vendor"
                    ? "vendor"
                    : "household";
          setRole(nextRole);
          goTo(`/app/${nextRole}`);
          setFeedbackToast(
            nextRole === "admin"
              ? "Welcome to GoShop operations."
              : nextRole === "vendor" && agent
                ? "Welcome back. Your vendor workspace is ready."
                : nextRole === "household" && household
                  ? "Welcome back. Your household workspace is ready."
                  : "Welcome back. Finish setting up your workspace.",
          );
          setLoading(false);
          return;
        }
        if (
          activeRole === "household" &&
          pathname.endsWith("/household") &&
          !household &&
          (agent || workspace.isAdmin)
        ) {
          const nextRole: Role = workspace.isAdmin ? "admin" : "vendor";
          setRole(nextRole);
          goTo(`/app/${nextRole}`);
          setLoading(false);
          return;
        }
        if (activeRole === "admin" && !workspace.isAdmin) {
          setSetupState("admin-denied");
          setOrders([]);
          setAdminVendors([]);
          setAdminDisputes([]);
          setLoading(false);
          return;
        }
        if (activeRole === "admin") setSetupState("ready");
        else if (activeRole === "household")
          setSetupState(household ? "ready" : "no-household");
        else if (!agent) setSetupState("no-vendor");
        else if (agent.verification_status !== "verified")
          setSetupState("pending-vendor");
        else setSetupState("ready");

        setRequests(workspace.requests ?? []);
        setQuotes(workspace.quotes ?? []);
        setOrders(
          (workspace.orders ?? []).map((order) => ({
            ...order,
            order_basket_changes: [...(order.order_basket_changes ?? [])].sort(
              (a, b) =>
                String(a.created_at).localeCompare(String(b.created_at)),
            ),
          })),
        );
        setAdminVendors(workspace.vendors ?? []);
        setAdminDisputes(workspace.disputes ?? []);
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Could not load your GoShop workspace.",
        );
      }
      setLoading(false);
    },
    [role, localMode, pathname],
  );

  useEffect(() => {
    if (localMode) {
      setSession(localSession);
      void loadWorkspace(localSession);
      return;
    }
    if (!firebaseAuth) {
      setLoading(false);
      return;
    }
    const auth = firebaseAuth;
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      if (!user) {
        loginWorkspaceIntent.current = null;
        setAdminAccounts([]);
        setAdminAccountsNextPageToken(null);
        setWorkspaceEntryLoading(false);
        setSession(null);
        setRequests([]);
        setQuotes([]);
        setOrders([]);
        setHasHousehold(false);
        setHasVendorProfile(false);
        setIsAdmin(false);
        setBusy(false);
        setLoading(false);
        return;
      }

      if (signupInProgress.current) {
        setLoading(false);
        return;
      }

      if (!user.emailVerified) {
        loginWorkspaceIntent.current = null;
        setSession(null);
        setWorkspaceEntryLoading(false);
        setRequests([]);
        setQuotes([]);
        setOrders([]);
        setHasHousehold(false);
        setHasVendorProfile(false);
        setIsAdmin(false);
        setBusy(true);
        setLoading(true);
        setError("");
        try {
          await sendEmailVerification(user, emailVerificationSettings());
          setSignupNotice(
            `Please verify ${user.email ?? "your email address"}. We sent you a fresh verification link.`,
          );
        } catch (error) {
          setError(firebaseErrorMessage(error));
        } finally {
          try {
            await firebaseSignOut(auth);
          } finally {
            setBusy(false);
            setLoading(false);
          }
        }
        return;
      }

      setWorkspaceEntryLoading(true);
      setLoading(true);
      setError("");
      try {
        const onboarding = signupDraftFor(user);
        const fullName =
          user.displayName ??
          (typeof onboarding?.contactName === "string"
            ? onboarding.contactName
            : typeof onboarding?.householdName === "string"
              ? onboarding.householdName
              : undefined);
        let token = await user.getIdToken();
        let bootstrap = await apiRequest<{
          profile: { user_id?: string } | null;
          roleRefreshRequired: boolean;
        }>("/v1/auth/profile", {
          method: "POST",
          body: JSON.stringify({ fullName }),
          token,
        });
        if (bootstrap.roleRefreshRequired) {
          token = await user.getIdToken(true);
          bootstrap = await apiRequest("/v1/auth/profile", {
            method: "POST",
            body: JSON.stringify({ fullName }),
            token,
          });
        }
        if (
          onboarding?.role === "household" &&
          typeof onboarding.householdName === "string" &&
          typeof onboarding.address === "string" &&
          typeof onboarding.serviceArea === "string"
        ) {
          await apiRequest("/v1/households", {
            method: "POST",
            body: JSON.stringify({
              name: onboarding.householdName,
              address: onboarding.address,
              serviceArea: onboarding.serviceArea,
              familySize: Number(onboarding.familySize ?? 4),
            }),
          });
        } else if (
          onboarding?.role === "vendor" &&
          typeof onboarding.contactName === "string" &&
          typeof onboarding.phone === "string" &&
          typeof onboarding.businessName === "string" &&
          typeof onboarding.serviceArea === "string" &&
          typeof onboarding.category === "string"
        ) {
          await apiRequest("/v1/vendors/application", {
            method: "POST",
            body: JSON.stringify({
              contactName: onboarding.contactName,
              phone: onboarding.phone,
              businessName: onboarding.businessName,
              serviceArea: onboarding.serviceArea,
              agentType: onboarding.category,
            }),
          });
        }
        const requestedWorkspace = loginWorkspaceIntent.current;
        if (requestedWorkspace) {
          const workspaceIdentity = await apiRequest<{
            agent: { business_name?: string } | null;
            households: { households?: unknown | null }[];
            isAdmin: boolean;
          }>(`/v1/me/workspace?type=${requestedWorkspace.role}`, { token });
          if (
            requestedWorkspace.role === "admin" &&
            !workspaceIdentity.isAdmin
          ) {
            throw new Error(
              "This account is not authorized for GoShop admin. Use an account granted admin access.",
            );
          } else if (
            requestedWorkspace.role !== "admin" &&
            workspaceIdentity.isAdmin
          ) {
            throw new Error(
              "This is an admin account. Sign in at the GoShop admin login page.",
            );
          } else if (requestedWorkspace.role === "vendor") {
            const normalizeBusinessName = (value: string) =>
              value.trim().replace(/\s+/g, " ").toLocaleLowerCase();
            const savedName = workspaceIdentity.agent?.business_name ?? "";
            if (!savedName) {
              throw new Error(
                "No vendor profile is linked to this email. Check the email or choose Household sign-in.",
              );
            }
            if (
              normalizeBusinessName(savedName) !==
              normalizeBusinessName(requestedWorkspace.businessName)
            ) {
              throw new Error(
                "That business name doesn’t match the vendor account linked to this email. Check the spelling and try again.",
              );
            }
          } else if (
            workspaceIdentity.agent &&
            !workspaceIdentity.households?.some((item) => item.households)
          ) {
            throw new Error(
              "This email is linked to a vendor account. Choose Vendor sign-in to continue.",
            );
          }
        }
        const profileId = bootstrap.profile?.user_id;
        if (typeof profileId !== "string")
          throw new Error(
            "Could not create a GoShop profile for this Firebase account.",
          );
        const activeSession = toAppSession(user, profileId);
        if (active) {
          setSession(activeSession);
          setBusy(false);
          await loadWorkspace(activeSession, requestedWorkspace?.role);
          loginWorkspaceIntent.current = null;
          setWorkspaceEntryLoading(false);
          localStorage.removeItem(SIGNUP_DRAFT_KEY);
        }
      } catch (error) {
        if (!active) return;
        setSession(null);
        setWorkspaceEntryLoading(false);
        setError(firebaseErrorMessage(error));
        try {
          if (firebaseAuth) await firebaseSignOut(firebaseAuth);
        } catch {
          // Keep the profile setup error visible if the local sign-out fails.
        }
        setBusy(false);
        setLoading(false);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [loadWorkspace, localMode]);

  useEffect(() => {
    if (session && (apiConfigured || localMode)) void loadWorkspace(session);
  }, [role, session, loadWorkspace, localMode]);

  useEffect(() => {
    if (!session || !apiConfigured) return;
    const interval = window.setInterval(
      () => void loadWorkspace(session),
      20_000,
    );
    return () => window.clearInterval(interval);
  }, [session, loadWorkspace]);

  const liveStatus = useMemo(
    () =>
      localMode
        ? "Local browser preview"
        : session
          ? "Connected securely"
          : "Sign in to continue",
    [localMode, session],
  );
  const outstandingQuotes = quotes.length;
  const quoteTotal = (selectedRequest?.request_items ?? []).reduce(
    (sum, item) =>
      sum +
      (quoteUnavailable[item.request_item_id]
        ? 0
        : Number(quoteLinePrices[item.request_item_id] || 0) * item.quantity),
    0,
  );
  const openMarketRequest = () => {
    if (localMode && !readLocalStore().household) {
      setSetupState("no-household");
      return;
    }
    setComposerOpen(true);
    setParsedItems([]);
    setAiMessage("");
  };

  async function handleListUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setListText(text);
    setAiMessage(
      `Loaded ${file.name}. Review the list, then ask GoShop to organize it.`,
    );
    setParsedItems([]);
    setComposerOpen(true);
    event.target.value = "";
  }

  function startVoiceNote() {
    setComposerOpen(true);
    setParsedItems([]);
    setAiMessage("Allow microphone access and speak your shopping list.");
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setAiMessage(
        "Voice input is not available in this browser. Type your list instead.",
      );
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = "en-NG";
    recognition.interimResults = false;
    recognition.onresult = (event: any) => {
      setListText(
        (current) =>
          `${current}${current ? "\n" : ""}${event.results[0][0].transcript}`,
      );
      setAiMessage(
        "Voice note transcribed on this device. Review before sending.",
      );
    };
    recognition.onerror = () =>
      setAiMessage(
        "Voice capture did not complete. You can type your list instead.",
      );
    recognition.start();
  }

  async function handleAuth(e: FormEvent) {
    e.preventDefault();
    if (!firebaseConfigured || !firebaseAuth) {
      setError(firebaseConfigurationError);
      return;
    }
    setBusy(true);
    setError("");
    const requestedRole: Role =
      pathname === "/admin/login" ? "admin" : signInRole;
    if (requestedRole === "vendor" && !signInBusinessName.trim()) {
      setBusy(false);
      setError("Enter the registered business name for this vendor account.");
      return;
    }
    loginWorkspaceIntent.current = {
      role: requestedRole,
      businessName: signInBusinessName,
    };
    try {
      const credential = await signInWithEmailAndPassword(
        firebaseAuth,
        authEmail.trim(),
        authPassword,
      );
      if (credential.user.emailVerified) setSignupNotice("");
    } catch (error) {
      loginWorkspaceIntent.current = null;
      const code =
        typeof error === "object" && error && "code" in error
          ? String(error.code)
          : "";
      if (code === "auth/user-not-found") {
        setError(
          pathname === "/admin/login"
            ? "No GoShop admin account was found for that email."
            : "No GoShop account was found for that email. Choose an account type to create one.",
        );
        setAuthPassword("");
        if (pathname !== "/admin/login") {
          setSignupRole(signInRole);
          router.push("/signup");
        }
      } else {
        setError(firebaseErrorMessage(error));
      }
      setBusy(false);
    }
  }

  async function handleGoogleAuth() {
    if (!firebaseConfigured || !firebaseAuth) {
      setError(firebaseConfigurationError);
      return;
    }
    if (pathname === "/admin/login") {
      setError("Admin access uses the dedicated email and password sign-in.");
      return;
    }
    setBusy(true);
    setError("");
    if (signInRole === "vendor" && !signInBusinessName.trim()) {
      setBusy(false);
      setError("Enter the registered business name for this vendor account.");
      return;
    }
    loginWorkspaceIntent.current = {
      role: signInRole,
      businessName: signInBusinessName,
    };
    try {
      const credential = await signInWithPopup(
        firebaseAuth,
        new GoogleAuthProvider(),
      );
      if (credential.user.emailVerified) setSignupNotice("");
    } catch (error) {
      loginWorkspaceIntent.current = null;
      setBusy(false);
      setError(
        error instanceof Error ? error.message : firebaseErrorMessage(error),
      );
    }
  }

  async function loadMoreAdminAccounts() {
    if (!adminAccountsNextPageToken) return;
    setBusy(true);
    setError("");
    try {
      const page = await apiRequest<{
        users: AdminAccount[];
        nextPageToken: string | null;
      }>(
        `/v1/admin/accounts?pageToken=${encodeURIComponent(adminAccountsNextPageToken)}`,
      );
      setAdminAccounts((current) => [...current, ...(page.users ?? [])]);
      setAdminAccountsNextPageToken(page.nextPageToken ?? null);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not load more accounts.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function setAdminAccountDisabled(account: AdminAccount) {
    const disabled = !account.disabled;
    const action = disabled ? "disable" : "restore access to";
    if (
      !window.confirm(
        `Are you sure you want to ${action} ${account.email ?? account.uid}?`,
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      await apiRequest(
        `/v1/admin/accounts/${encodeURIComponent(account.uid)}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ disabled }),
        },
      );
      setAdminAccounts((current) =>
        current.map((item) =>
          item.uid === account.uid ? { ...item, disabled } : item,
        ),
      );
      setFeedbackToast(
        disabled ? "Account access disabled." : "Account access restored.",
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not update this account.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function revokeAdminAccountSessions(account: AdminAccount) {
    if (
      !window.confirm(
        `Revoke refresh sessions for ${account.email ?? account.uid}?`,
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      await apiRequest(
        `/v1/admin/accounts/${encodeURIComponent(account.uid)}/revoke-sessions`,
        { method: "POST" },
      );
      setFeedbackToast(
        "Sessions revoked. The account will need to sign in again.",
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not revoke this account's sessions.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function sendPasswordReset() {
    if (!firebaseAuth) {
      setError(firebaseConfigurationError);
      return;
    }
    if (!authEmail.trim()) {
      setError("Enter your email address first, then request a reset link.");
      return;
    }
    setBusy(true);
    setError("");
    setSignupNotice("");
    try {
      await sendPasswordResetEmail(firebaseAuth, authEmail.trim(), {
        url: `${window.location.origin}/login`,
        handleCodeInApp: false,
      });
      setSignupNotice(
        "If an account exists for that address, a password reset link is on its way.",
      );
    } catch (error) {
      setError(firebaseErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function completePasswordReset(password: string) {
    if (!firebaseAuth || !passwordResetCode) {
      setError(
        "This password reset link is invalid or has expired. Request a new one.",
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      await confirmPasswordReset(firebaseAuth, passwordResetCode, password);
      setPasswordResetCode("");
      setPasswordRecovery(false);
      setSignupNotice("Password updated. Sign in with your new password.");
      router.replace("/login");
    } catch (error) {
      setError(firebaseErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function createAccount(draft: SignupDraft) {
    if (!firebaseConfigured || !firebaseAuth) {
      setError(firebaseConfigurationError);
      return;
    }
    setBusy(true);
    setError("");
    setSignupNotice("");
    const fullName =
      draft.role === "vendor" ? draft.contactName : draft.householdName;
    const onboarding =
      draft.role === "household"
        ? {
            role: draft.role,
            householdName: draft.householdName,
            address: draft.address,
            serviceArea: draft.serviceArea,
            familySize: draft.familySize,
          }
        : {
            role: draft.role,
            contactName: draft.contactName,
            phone: draft.phone,
            businessName: draft.businessName,
            serviceArea: draft.serviceArea,
            category: draft.category,
          };
    localStorage.setItem(
      SIGNUP_DRAFT_KEY,
      JSON.stringify({ email: draft.email, onboarding }),
    );
    signupInProgress.current = true;
    try {
      const credential = await createUserWithEmailAndPassword(
        firebaseAuth,
        draft.email.trim(),
        draft.password,
      );
      try {
        await updateProfile(credential.user, { displayName: fullName });
      } catch {
        // The saved onboarding draft still supplies the profile name at sign-in.
      }
      let verificationMessage = `Account created. Verify the link we sent to ${draft.email.trim()}, then sign in.`;
      try {
        await sendEmailVerification(
          credential.user,
          emailVerificationSettings(),
        );
      } catch {
        verificationMessage =
          "Account created, but we could not send the verification email. Sign in to request a fresh link.";
      }
      await firebaseSignOut(firebaseAuth);
      signupInProgress.current = false;
      setAuthEmail(draft.email.trim());
      setAuthPassword("");
      setSignupNotice(verificationMessage);
      sessionStorage.setItem(SIGNUP_NOTICE_KEY, verificationMessage);
      setBusy(false);
      router.replace("/login");
    } catch (error) {
      signupInProgress.current = false;
      localStorage.removeItem(SIGNUP_DRAFT_KEY);
      setError(
        error instanceof Error ? error.message : firebaseErrorMessage(error),
      );
      setBusy(false);
    }
  }

  async function createHousehold(e: FormEvent) {
    e.preventDefault();
    if (localMode) {
      const db = readLocalStore();
      db.household = {
        name: householdName,
        address,
        serviceArea: householdServiceArea,
        familySize: Number(familySize),
      };
      writeLocalStore(db);
      setSetupState("ready");
      setLoading(false);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await apiRequest("/v1/households", {
        method: "POST",
        body: JSON.stringify({
          name: householdName,
          address,
          serviceArea: householdServiceArea,
          familySize: Number(familySize),
        }),
      });
      setSetupState("ready");
      setFeedbackToast("Your household workspace is ready.");
      if (session) await loadWorkspace(session);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not create your household.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function registerVendor(e: FormEvent) {
    e.preventDefault();
    if (!session) return;
    if (localMode) {
      const db = readLocalStore();
      db.vendors.push({
        agent_id: crypto.randomUUID(),
        user_id: session.user.id,
        business_name: businessName,
        agent_type: vendorCategory,
        service_area: serviceArea,
        verification_status: "pending",
        created_at: new Date().toISOString(),
      });
      writeLocalStore(db);
      setSetupState("pending-vendor");
      setVendorName(businessName);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await apiRequest("/v1/vendors/application", {
        method: "POST",
        body: JSON.stringify({
          contactName: vendorContactName,
          phone: vendorPhone,
          businessName,
          agentType: vendorCategory,
          serviceArea,
        }),
      });
      setSetupState("pending-vendor");
      setFeedbackToast("Your vendor application was submitted for review.");
      await loadWorkspace(session);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not submit your vendor application.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function interpretList() {
    if (localMode) {
      const lines = listText
        .split(/[\n,]+/)
        .map((line) => line.trim())
        .filter(Boolean);
      const items = lines.map((line) => {
        const match = line.match(/^(.*?)\s+(\d+(?:\.\d+)?)\s*([\p{L}]+)?$/u);
        return {
          item_name: (match?.[1] || line).trim(),
          quantity: Number(match?.[2] || 1),
          unit: match?.[3] || "item",
          substitution_allowed: false,
        };
      });
      setParsedItems(items);
      setAiMessage(
        "Local preview: list split into editable items. AI interpretation needs the connected backend.",
      );
      return;
    }
    setBusy(true);
    setAiMessage("");
    try {
      const data = await apiRequest<{ items?: ParsedItem[]; note?: string }>(
        "/v1/intelligence/interpret-list",
        { method: "POST", body: JSON.stringify({ text: listText }) },
      );
      const items = (data?.items ?? []) as ParsedItem[];
      setParsedItems(items);
      setAiMessage(
        data?.note ?? "Review each item before sending your request.",
      );
    } catch (error) {
      setAiMessage(
        `AI could not interpret this list: ${error instanceof Error ? error.message : "service unavailable"}. You can still add items manually.`,
      );
    } finally {
      setBusy(false);
    }
  }

  async function submitRequest(e: FormEvent) {
    e.preventDefault();
    if (!session || parsedItems.length === 0) return;
    if (localMode) {
      const db = readLocalStore();
      if (!db.household) {
        setError("Set up your household before creating a request.");
        return;
      }
      const requestId = crypto.randomUUID();
      const request: ShoppingRequest = {
        request_id: requestId,
        title:
          parsedItems
            .slice(0, 3)
            .map((item) => item.item_name)
            .join(", ") +
          (parsedItems.length > 3 ? ` +${parsedItems.length - 3} items` : ""),
        status: "published",
        budget_limit: budget ? Number(budget) : null,
        created_at: new Date().toISOString(),
        request_items: parsedItems.map((item) => ({
          ...item,
          request_item_id: crypto.randomUUID(),
          preferred_brand: item.preferred_brand ?? null,
        })),
      };
      db.requests.unshift(request);
      writeLocalStore(db);
      setComposerOpen(false);
      setListText("");
      setParsedItems([]);
      setBudget("");
      await loadWorkspace(session);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await apiRequest("/v1/shopping/requests", {
        method: "POST",
        body: JSON.stringify({
          title:
            parsedItems
              .slice(0, 3)
              .map((i) => i.item_name)
              .join(", ") +
            (parsedItems.length > 3 ? ` +${parsedItems.length - 3} items` : ""),
          budgetLimit: budget ? Number(budget) : null,
          rawInput: listText,
          aiParseNote: aiMessage || null,
          items: parsedItems.map((item) => ({
            item_name: item.item_name,
            quantity: item.quantity,
            unit: item.unit,
            preferred_brand: item.preferred_brand ?? null,
            substitution_allowed: item.substitution_allowed ?? false,
          })),
        }),
      });
    } catch (error) {
      setBusy(false);
      setError(
        error instanceof Error
          ? error.message
          : "Could not send your shopping request.",
      );
      return;
    }
    setComposerOpen(false);
    setListText("");
    setParsedItems([]);
    setBudget("");
    setBusy(false);
    setFeedbackToast("Your shopping request was sent to local vendors.");
    await loadWorkspace(session);
  }

  async function submitQuote(e: FormEvent) {
    e.preventDefault();
    if (!session || !selectedRequest) return;
    if (localMode) {
      const db = readLocalStore();
      const vendor = db.vendors.find(
        (item) => item.user_id === session.user.id,
      );
      if (!vendor) {
        setError("Register this local vendor first.");
        return;
      }
      const quoteItems = (selectedRequest.request_items ?? []).map((item) => ({
        item_name: item.item_name,
        quantity: item.quantity,
        unit: item.unit,
        unit_price: Number(quoteLinePrices[item.request_item_id] || 0),
        availability: quoteUnavailable[item.request_item_id]
          ? "unavailable"
          : "available",
        proposed_substitution: null,
      }));
      const total = quoteItems.reduce(
        (sum, item) => sum + item.unit_price * item.quantity,
        0,
      );
      if (total <= 0) {
        setError("Enter at least one available item with a price.");
        return;
      }
      const quote = {
        quote_id: crypto.randomUUID(),
        request_id: selectedRequest.request_id,
        total_amount: total,
        currency: "NGN",
        delivery_estimate: new Date(
          Date.now() + Number(quoteEta || 45) * 60000,
        ).toISOString(),
        expires_at: new Date(Date.now() + 30 * 60000).toISOString(),
        status: "submitted",
        agent_profiles: {
          business_name: vendor.business_name,
          rating_average: null,
          service_area: vendor.service_area,
        },
        shopping_requests: { title: selectedRequest.title },
        quote_items: quoteItems,
      } as Quote;
      db.quotes = db.quotes.filter(
        (item) => item.request_id !== selectedRequest.request_id,
      );
      db.quotes.unshift(quote);
      db.requests = db.requests.map((request) =>
        request.request_id === selectedRequest.request_id
          ? { ...request, status: "quoted" }
          : request,
      );
      writeLocalStore(db);
      setSelectedRequest(null);
      setQuoteLinePrices({});
      setQuoteUnavailable({});
      setQuoteEta("");
      setQuoteMessage("");
      await loadWorkspace(session);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await apiRequest(`/v1/shopping/quotes/${selectedRequest.request_id}`, {
        method: "POST",
        body: JSON.stringify({
          items: (selectedRequest.request_items ?? []).map((item) => ({
            request_item_id: item.request_item_id,
            unit_price: Number(quoteLinePrices[item.request_item_id] || 0),
            availability: quoteUnavailable[item.request_item_id]
              ? "unavailable"
              : "available",
          })),
          etaMinutes: Number(quoteEta),
          note: quoteMessage.trim() || null,
        }),
      });
      setSelectedRequest(null);
      setQuoteLinePrices({});
      setQuoteUnavailable({});
      setQuoteEta("");
      setQuoteMessage("");
      setFeedbackToast("Your quote has been sent to the household.");
      await loadWorkspace(session);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not submit your quote.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function acceptQuote(quoteId: string) {
    if (localMode) {
      const db = readLocalStore();
      const quote = db.quotes.find((item) => item.quote_id === quoteId);
      if (!quote) {
        setError("Quote not found.");
        return;
      }
      const expiryTime = quote.expires_at
        ? Date.parse(quote.expires_at)
        : Number.NaN;
      if (
        quote.status !== "submitted" ||
        !Number.isFinite(expiryTime) ||
        expiryTime <= Date.now()
      ) {
        setError("This quote is no longer available.");
        return;
      }
      const request = db.requests.find(
        (item) => item.request_id === quote.request_id,
      );
      if (!request) {
        setError("Request not found.");
        return;
      }
      if (!["published", "quoted"].includes(request.status)) {
        setError("This request is no longer open.");
        return;
      }
      const order = {
        order_id: crypto.randomUUID(),
        status: "awaiting_payment",
        total_amount: quote.total_amount,
        currency: quote.currency,
        created_at: new Date().toISOString(),
        items_snapshot: quote.quote_items ?? [],
        agent_id: db.vendors.find(
          (item) => item.business_name === quote.agent_profiles?.business_name,
        )?.agent_id,
        events: [
          {
            event_type: "order_accepted",
            occurred_at: new Date().toISOString(),
            note: "Quote accepted; choose a payment method to continue",
          },
        ],
      };
      db.orders.unshift(order);
      db.quotes = db.quotes.map((item) =>
        item.request_id === request.request_id
          ? {
              ...item,
              status: item.quote_id === quoteId ? "accepted" : "rejected",
            }
          : item,
      );
      db.requests = db.requests.map((item) =>
        item.request_id === request.request_id
          ? { ...item, status: "accepted" }
          : item,
      );
      writeLocalStore(db);
      await loadWorkspace(localSession);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await apiRequest(`/v1/shopping/quotes/${quoteId}/accept`, {
        method: "POST",
      });
      setFeedbackToast("Quote accepted. Choose a payment method to continue.");
      if (session) await loadWorkspace(session);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not accept this quote.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function rejectQuote(quoteId: string, reason: string) {
    const cleanReason = reason.trim();
    if (cleanReason.length < 2 || cleanReason.length > 240) {
      setError("Choose a reason between 2 and 240 characters.");
      return;
    }
    setError("");
    if (localMode) {
      const db = readLocalStore();
      const quote = db.quotes.find((item) => item.quote_id === quoteId);
      const request =
        quote &&
        db.requests.find((item) => item.request_id === quote.request_id);
      if (!quote || quote.status !== "submitted" || !request) {
        setError("This quote is no longer available.");
        return;
      }
      if (!["published", "quoted"].includes(request.status)) {
        setError("This request already has an outcome.");
        return;
      }
      quote.status = "rejected";
      quote.rejection_reason = cleanReason;
      const otherOpenQuotes = db.quotes.some(
        (item) =>
          item.request_id === request.request_id && item.status === "submitted",
      );
      if (!otherOpenQuotes && request.status === "quoted") {
        request.status = "published";
      }
      writeLocalStore(db);
      await loadWorkspace(localSession);
      return;
    }
    setBusy(true);
    try {
      await apiRequest(`/v1/shopping/quotes/${quoteId}/reject`, {
        method: "POST",
        body: JSON.stringify({ reason: cleanReason }),
      });
      setFeedbackToast("Quote declined.");
      if (session) await loadWorkspace(session);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not reject this quote.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function selectPaymentMethod(
    orderId: string,
    method: OrderPaymentMethod,
  ) {
    setError("");
    if (localMode) {
      const db = readLocalStore();
      const order = db.orders.find((item) => item.order_id === orderId);
      if (!order || order.status !== "awaiting_payment") {
        setError("This order is no longer waiting for a payment method.");
        return;
      }
      order.payment_method = method;
      writeLocalStore(db);
      await loadWorkspace(localSession);
      return;
    }
    setBusy(true);
    try {
      await apiRequest(`/v1/orders/${orderId}/payment-method`, {
        method: "PATCH",
        body: JSON.stringify({ method }),
      });
      setFeedbackToast("Your payment preference was saved.");
      if (session) await loadWorkspace(session);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not select this payment method.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function updateOrderStatus(orderId: string, nextStatus: string) {
    if (localMode) {
      const db = readLocalStore();
      const order = db.orders.find((item) => item.order_id === orderId);
      if (!order) return;
      order.status = nextStatus;
      order.events = [
        ...(order.events ?? []),
        {
          event_type: nextStatus,
          occurred_at: new Date().toISOString(),
          note:
            order.status === "shopping"
              ? "Local preview order status updated."
              : "",
        },
      ];
      writeLocalStore(db);
      await loadWorkspace(localSession);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await apiRequest(`/v1/orders/${orderId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus, note: null }),
      });
      setFeedbackToast("Order status updated.");
      if (session) await loadWorkspace(session);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not update this order.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function requestBasketChange(
    orderId: string,
    items: BasketItem[],
    reason: string,
  ) {
    if (!session) return;
    if (localMode) {
      const db = readLocalStore();
      const order = db.orders.find((item) => item.order_id === orderId);
      if (
        !order ||
        !["shopping", "awaiting_customer_approval"].includes(order.status)
      ) {
        setError("This order is not accepting basket changes.");
        return;
      }
      if (
        order.order_basket_changes?.some(
          (change: BasketChange) => change.status === "pending",
        )
      ) {
        setError("A basket change is already waiting for household approval.");
        return;
      }
      const total = items.reduce(
        (sum, item) =>
          sum +
          (item.availability === "unavailable"
            ? 0
            : item.quantity * item.unit_price),
        0,
      );
      if (!items.length || total <= 0 || reason.trim().length < 5) {
        setError("Keep at least one priced item and explain the change.");
        return;
      }
      const change: BasketChange = {
        change_id: crypto.randomUUID(),
        order_id: orderId,
        previous_total: Number(order.total_amount),
        proposed_total: total,
        currency: order.currency ?? "NGN",
        items_snapshot: items,
        reason: reason.trim(),
        status: "pending",
        created_at: new Date().toISOString(),
      };
      order.order_basket_changes = [
        ...(order.order_basket_changes ?? []),
        change,
      ];
      order.status = "awaiting_customer_approval";
      order.events = [
        ...(order.events ?? []),
        {
          event_type: "basket_change_requested",
          occurred_at: change.created_at,
          note: reason.trim(),
        },
      ];
      writeLocalStore(db);
      await loadWorkspace(localSession);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await apiRequest(`/v1/orders/${orderId}/basket-changes`, {
        method: "POST",
        body: JSON.stringify({ items, reason: reason.trim() }),
      });
      setFeedbackToast("Your basket change is waiting for household review.");
      await loadWorkspace(session);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not request this basket change.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function decideBasketChange(changeId: string, approve: boolean) {
    if (!session) return;
    if (localMode) {
      const db = readLocalStore();
      const order = db.orders.find((item) =>
        item.order_basket_changes?.some(
          (change: BasketChange) => change.change_id === changeId,
        ),
      );
      const change = order?.order_basket_changes?.find(
        (item: BasketChange) => item.change_id === changeId,
      ) as BasketChange | undefined;
      if (
        !order ||
        !change ||
        order.status !== "awaiting_customer_approval" ||
        change.status !== "pending"
      ) {
        setError("This basket change is no longer waiting for approval.");
        return;
      }
      change.status = approve ? "approved" : "declined";
      change.decided_at = new Date().toISOString();
      order.events = [
        ...(order.events ?? []),
        {
          event_type: approve
            ? "basket_change_approved"
            : "basket_change_declined",
          occurred_at: change.decided_at,
          note: approve
            ? "Household approved the revised basket and total"
            : "Household declined; vendor must revise and resubmit",
        },
      ];
      if (approve) {
        order.items_snapshot = change.items_snapshot;
        order.total_amount = change.proposed_total;
        order.status = "shopping";
      }
      writeLocalStore(db);
      await loadWorkspace(localSession);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await apiRequest(`/v1/basket-changes/${changeId}`, {
        method: "PATCH",
        body: JSON.stringify({ approve }),
      });
      setFeedbackToast(
        approve ? "Basket change approved." : "Basket change declined.",
      );
      await loadWorkspace(session);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not record your decision.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelivery(orderId: string, issue?: string) {
    if (localMode) {
      const db = readLocalStore();
      const order = db.orders.find((item) => item.order_id === orderId);
      if (!order) return;
      if (issue) {
        order.status = "disputed";
        const dispute = {
          dispute_id: crypto.randomUUID(),
          order_id: orderId,
          reason: "delivery_issue",
          description: issue,
          status: "open",
          created_at: new Date().toISOString(),
        };
        db.disputes.unshift(dispute);
        order.events = [
          ...(order.events ?? []),
          {
            event_type: "dispute_opened",
            occurred_at: new Date().toISOString(),
            note: "Household reported a delivery issue",
          },
        ];
      } else {
        order.status = "completed";
        order.events = [
          ...(order.events ?? []),
          {
            event_type: "customer_confirmed",
            occurred_at: new Date().toISOString(),
            note: "Delivery confirmed by household",
          },
        ];
      }
      writeLocalStore(db);
      await loadWorkspace(localSession);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await apiRequest(`/v1/orders/${orderId}/confirm-delivery`, {
        method: "POST",
        body: JSON.stringify({ issue: issue ?? null }),
      });
      setFeedbackToast(
        issue
          ? "Your delivery issue was reported."
          : "Delivery confirmed. Thank you.",
      );
      if (session) await loadWorkspace(session);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not confirm delivery.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function verifyVendor(agentId: string, nextStatus: string) {
    if (localMode) {
      const db = readLocalStore();
      db.vendors = db.vendors.map((vendor) =>
        vendor.agent_id === agentId
          ? { ...vendor, verification_status: nextStatus }
          : vendor,
      );
      writeLocalStore(db);
      await loadWorkspace(localSession);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await apiRequest(`/v1/admin/vendors/${agentId}/verification`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      setFeedbackToast("Vendor verification was updated.");
      if (session) await loadWorkspace(session);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not update vendor verification.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function resolveDispute(disputeId: string) {
    if (localMode) {
      const resolution = window.prompt("Resolution note for the local preview");
      if (!resolution?.trim()) return;
      const db = readLocalStore();
      const dispute = db.disputes.find((item) => item.dispute_id === disputeId);
      if (dispute) {
        dispute.status = "resolved";
        dispute.resolution = resolution.trim();
        const order = db.orders.find(
          (item) => item.order_id === dispute.order_id,
        );
        if (order) order.status = "resolved";
      }
      writeLocalStore(db);
      await loadWorkspace(localSession);
      return;
    }
    const resolution = window.prompt("Resolution note for the audit trail");
    if (!resolution?.trim()) return;
    setBusy(true);
    setError("");
    try {
      await apiRequest(`/v1/admin/disputes/${disputeId}/resolve`, {
        method: "POST",
        body: JSON.stringify({ resolution: resolution.trim() }),
      });
      setFeedbackToast("Dispute resolution was recorded.");
      if (session) await loadWorkspace(session);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not resolve this dispute.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    const returnPath = role === "admin" ? "/admin/login" : "/login";
    localStorage.removeItem(localPreviewKey);
    setIsAdmin(false);
    if (firebaseAuth) {
      try {
        await firebaseSignOut(firebaseAuth);
      } catch (error) {
        setError(firebaseErrorMessage(error));
      }
    }
    setSession(null);
    setRole("household");
    setRequests([]);
    setQuotes([]);
    setOrders([]);
    goTo(returnPath);
  }

  return {
    isConfigured: apiConfigured,
    localMode,
    session,
    pathname,
    role,
    setRole,
    tab,
    setTab,
    loading,
    workspaceEntryLoading,
    requests,
    quotes,
    vendorName,
    setupState,
    setSetupState,
    orders,
    adminVendors,
    adminDisputes,
    adminAccounts,
    adminAccountsNextPageToken,
    isAdmin,
    hasHousehold,
    hasVendorProfile,
    error,
    setError,
    feedbackToast,
    setFeedbackToast,
    busy,
    composerOpen,
    setComposerOpen,
    listText,
    setListText,
    parsedItems,
    aiMessage,
    budget,
    setBudget,
    selectedRequest,
    setSelectedRequest,
    quoteLinePrices,
    setQuoteLinePrices,
    quoteUnavailable,
    setQuoteUnavailable,
    quoteEta,
    setQuoteEta,
    quoteMessage,
    setQuoteMessage,
    authEmail,
    setAuthEmail,
    authPassword,
    setAuthPassword,
    signInRole,
    setSignInRole,
    signInBusinessName,
    setSignInBusinessName,
    signupNotice,
    passwordRecovery,
    businessName,
    setBusinessName,
    vendorContactName,
    setVendorContactName,
    vendorPhone,
    setVendorPhone,
    vendorCategory,
    setVendorCategory,
    serviceArea,
    setServiceArea,
    activeHouseholdName,
    householdName,
    setHouseholdName,
    address,
    setAddress,
    householdServiceArea,
    setHouseholdServiceArea,
    familySize,
    setFamilySize,
    listUploadRef,
    liveStatus,
    outstandingQuotes,
    quoteTotal,
    goTo,
    signupRole,
    startSignup,
    handleAuth,
    handleGoogleAuth,
    sendPasswordReset,
    completePasswordReset,
    createAccount,
    createHousehold,
    registerVendor,
    handleListUpload,
    startVoiceNote,
    interpretList,
    submitRequest,
    submitQuote,
    acceptQuote,
    rejectQuote,
    selectPaymentMethod,
    updateOrderStatus,
    requestBasketChange,
    decideBasketChange,
    confirmDelivery,
    verifyVendor,
    resolveDispute,
    loadMoreAdminAccounts,
    setAdminAccountDisabled,
    revokeAdminAccountSessions,
    signOut,
    openMarketRequest,
  };
}
