import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { ChangeEvent, FormEvent } from "react";
import {
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  verifyPasswordResetCode,
} from "firebase/auth";
import type { User as FirebaseUser } from "firebase/auth";
import { isConfigured, supabase } from "@/app/lib/supabase";
import { firebaseAuth, firebaseConfigured } from "@/app/lib/firebase";
import type { OrderPaymentMethod, Quote, ShoppingRequest } from "@/app/lib/supabase";
import {
  localPreviewKey,
  localSession,
  readLocalStore,
  writeLocalStore,
} from "@/app/types";
import type { AppSession, BasketChange, BasketItem, ParsedItem, Role } from "@/app/types";
import type { SignupDraft } from "@/app/types/onboarding";

const SIGNUP_DRAFT_KEY = "goshop-firebase-signup-draft";

function firebaseErrorMessage(error: unknown) {
  const code =
    typeof error === "object" && error && "code" in error
      ? String(error.code)
      : "";
  const messages: Record<string, string> = {
    "auth/invalid-credential": "That email and password combination was not recognized.",
    "auth/user-not-found": "No account was found for that email address.",
    "auth/wrong-password": "That email and password combination was not recognized.",
    "auth/email-already-in-use": "An account already exists for this email. Sign in instead.",
    "auth/weak-password": "Choose a stronger password with at least 8 characters.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/popup-closed-by-user": "Google sign-in was closed before it finished.",
    "auth/unauthorized-domain": "This domain is not authorized in Firebase Authentication settings.",
    "auth/operation-not-allowed": "This sign-in method is not enabled in Firebase Authentication.",
  };
  return messages[code] ?? (error instanceof Error ? error.message : "Authentication could not be completed.");
}

function signupDraftFor(user: FirebaseUser) {
  try {
    const saved = localStorage.getItem(SIGNUP_DRAFT_KEY);
    if (!saved) return undefined;
    const parsed = JSON.parse(saved) as { email?: string; onboarding?: Record<string, unknown> };
    return parsed.email?.toLowerCase() === user.email?.toLowerCase()
      ? parsed.onboarding
      : undefined;
  } catch {
    return undefined;
  }
}

function toAppSession(user: FirebaseUser, profileId = user.uid): AppSession {
  const onboarding = signupDraftFor(user);
  return {
    user: {
      id: profileId,
      email: user.email,
      user_metadata: {
        full_name: user.displayName ?? "",
        ...(onboarding ? { onboarding } : {}),
      },
    },
  };
}

async function waitForSupabaseRoleClaim(user: FirebaseUser) {
  for (let attempt = 0; attempt < 15; attempt += 1) {
    const token = await user.getIdTokenResult(attempt > 0);
    if (token.claims.role === "authenticated") return true;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  return false;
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
  const [requests, setRequests] = useState<ShoppingRequest[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [vendorName, setVendorName] = useState("");
  const [setupState, setSetupState] = useState<
    "ready" | "no-household" | "no-vendor" | "pending-vendor" | "admin-denied"
  >("ready");
  const [orders, setOrders] = useState<Record<string, any>[]>([]);
  const [adminVendors, setAdminVendors] = useState<Record<string, any>[]>([]);
  const [adminDisputes, setAdminDisputes] = useState<Record<string, any>[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [hasHousehold, setHasHousehold] = useState(false);
  const [hasVendorProfile, setHasVendorProfile] = useState(false);
  const [error, setError] = useState("");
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
  const [signupRole, setSignupRole] = useState<SignupDraft["role"]>("household");
  const listUploadRef = useRef<HTMLInputElement>(null);
  const appliedSignupDraft = useRef<string | null>(null);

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
    async (activeSession: AppSession) => {
      if (!supabase) {
        if (!localMode) return;
        setLoading(true);
        setError("");
        const db = readLocalStore();
        setHasHousehold(Boolean(db.household));
        setActiveHouseholdName(db.household?.name ?? "");
        const localVendor =
          db.vendors.find((item) => item.user_id === activeSession.user.id) ??
          (role === "vendor" ? db.vendors[0] : undefined);
        setHasVendorProfile(Boolean(localVendor));
        if (role === "household") {
          setSetupState(db.household ? "ready" : "no-household");
          setRequests(db.requests);
          setQuotes(db.quotes.filter((quote) => quote.status === "submitted"));
          setOrders(db.orders);
        } else if (role === "vendor") {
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
      const { data: memberships, error: membershipError } = await supabase
        .from("household_members")
        .select("household_id, households(name, delivery_address, family_size)")
        .eq("user_id", activeSession.user.id)
        .limit(1);
      if (membershipError) {
        setError(membershipError.message);
        setLoading(false);
        return;
      }
      const household = memberships?.[0]?.households as {
        name?: string;
      } | null;
      setActiveHouseholdName(household?.name ?? "");
      const { data: agent, error: agentError } = await supabase
        .from("agent_profiles")
        .select("agent_id, business_name, verification_status, service_area")
        .eq("user_id", activeSession.user.id)
        .maybeSingle();
      if (agentError) {
        setError(agentError.message);
        setLoading(false);
        return;
      }
      setHasHousehold(Boolean(household));
      setHasVendorProfile(Boolean(agent));
      setVendorName(agent?.business_name ?? "");
      if (appliedSignupDraft.current !== activeSession.user.id) {
        const draft = activeSession.user.user_metadata?.onboarding;
        if (draft && typeof draft === "object") {
          setHouseholdName(
            typeof draft.householdName === "string" ? draft.householdName : "",
          );
          setHouseholdServiceArea(
            typeof draft.serviceArea === "string" && draft.role === "household"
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
      const { data: adminFlag } = await supabase.rpc("is_current_user_admin");
      setIsAdmin(Boolean(adminFlag));
      if (pathname === "/login" || pathname === "/signup") {
        const metadataRole = activeSession.user.user_metadata?.onboarding?.role;
        const nextRole: Role = adminFlag
          ? "admin"
          : household
            ? "household"
            : agent
              ? "vendor"
              : metadataRole === "vendor"
                ? "vendor"
                : "household";
        setRole(nextRole);
        goTo(`/app/${nextRole}`);
        setLoading(false);
        return;
      }
      if (
        role === "household" &&
        pathname.endsWith("/household") &&
        !household &&
        (agent || adminFlag)
      ) {
        const nextRole: Role = adminFlag ? "admin" : "vendor";
        setRole(nextRole);
        goTo(`/app/${nextRole}`);
        setLoading(false);
        return;
      }
      if (role === "admin") {
        if (!adminFlag) {
          setSetupState("admin-denied");
          setOrders([]);
          setAdminVendors([]);
          setAdminDisputes([]);
          setLoading(false);
          return;
        }
        setOrders([]);
        setAdminVendors([]);
        setAdminDisputes([]);
        setSetupState("ready");
        setLoading(false);
        return;
      }
      if (role === "household") {
        setSetupState(household ? "ready" : "no-household");
      } else if (!agent) {
        setSetupState("no-vendor");
      } else if (agent.verification_status !== "verified") {
        setSetupState("pending-vendor");
      } else {
        setSetupState("ready");
      }
      if (role === "household") {
        if (!household) {
          setRequests([]);
          setQuotes([]);
          setLoading(false);
          return;
        }
        const { data, error: reqError } = await supabase
          .from("shopping_requests")
          .select(
            "request_id,title,status,budget_limit,created_at,request_items(request_item_id,item_name,quantity,unit,preferred_brand)",
          )
          .order("created_at", { ascending: false })
          .limit(30);
        if (reqError) setError(reqError.message);
        setRequests((data ?? []) as ShoppingRequest[]);
        const ids = (data ?? []).map((r) => r.request_id);
        if (ids.length) {
          const { data: quoteRows, error: quoteError } = await supabase
            .from("quotes")
            .select(
              "quote_id,request_id,total_amount,currency,delivery_estimate,expires_at,status,rejection_reason,agent_profiles(agent_id,business_name,rating_average,service_area),shopping_requests(title),quote_items(item_name,quantity,unit,unit_price,availability,proposed_substitution)",
            )
            .in("request_id", ids)
            .eq("status", "submitted")
            .order("created_at", { ascending: false });
          if (quoteError) setError(quoteError.message);
          setQuotes((quoteRows ?? []) as unknown as Quote[]);
        } else setQuotes([]);
        const { data: householdOrders, error: householdOrderError } =
          await supabase
            .from("orders")
            .select(
              "order_id,status,payment_method,total_amount,currency,created_at,quotes(agent_profiles(business_name)),order_events(event_type,note,occurred_at),order_basket_changes(change_id,previous_total,proposed_total,currency,items_snapshot,reason,status,created_at,decided_at)",
            )
            .in("status", [
              "awaiting_payment",
              "confirmed",
              "shopping",
              "awaiting_customer_approval",
              "ready_for_handoff",
              "out_for_delivery",
              "delivered",
              "completed",
              "disputed",
            ])
            .order("created_at", { ascending: false })
            .limit(30);
        if (householdOrderError) setError(householdOrderError.message);
        setOrders(
          (householdOrders ?? []).map((order) => ({
            ...order,
            order_basket_changes: [...(order.order_basket_changes ?? [])].sort(
              (a, b) => a.created_at.localeCompare(b.created_at),
            ),
          })) as unknown as Record<string, any>[],
        );
      } else if (agent?.verification_status === "verified") {
        const { data, error: reqError } = await supabase
          .from("shopping_requests")
          .select(
            "request_id,title,status,budget_limit,created_at,request_items(request_item_id,item_name,quantity,unit,preferred_brand)",
          )
          .in("status", ["published", "quoted"])
          .order("created_at", { ascending: true })
          .limit(30);
        if (reqError) setError(reqError.message);
        setRequests((data ?? []) as ShoppingRequest[]);
        setQuotes([]);
        const { data: orderRows, error: orderError } = await supabase
          .from("orders")
          .select(
            "order_id,status,payment_method,total_amount,currency,created_at,items_snapshot,households(name),quotes(agent_id,agent_profiles(business_name)),order_events(event_type,note,occurred_at),order_basket_changes(change_id,previous_total,proposed_total,currency,items_snapshot,reason,status,created_at,decided_at)",
          )
          .in("status", [
            "awaiting_payment",
            "confirmed",
            "shopping",
            "awaiting_customer_approval",
            "ready_for_handoff",
            "out_for_delivery",
            "delivered",
            "disputed",
          ])
          .order("created_at", { ascending: false })
          .limit(30);
        if (orderError) setError(orderError.message);
        setOrders(
          (orderRows ?? []).map((order) => ({
            ...order,
            order_basket_changes: [...(order.order_basket_changes ?? [])].sort(
              (a, b) => a.created_at.localeCompare(b.created_at),
            ),
          })) as unknown as Record<string, any>[],
        );
      } else {
        setRequests([]);
        setQuotes([]);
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
    let active = true;
    const unsubscribe = onAuthStateChanged(firebaseAuth, async (user) => {
      if (!active) return;
      if (!user) {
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

      setLoading(true);
      setError("");
      if (!supabase) {
        setSession(null);
        setError("GoShop workspace setup is incomplete. Connect the Supabase project URL and publishable key before creating or opening an account.");
        setBusy(false);
        setLoading(false);
        return;
      }

      try {
        const hasRoleClaim = await waitForSupabaseRoleClaim(user);
        if (!hasRoleClaim) {
          setSession(null);
          setError("Firebase account is ready, but the GoShop access claim is not configured yet. Deploy the Firebase auth claim function, then sign in again.");
          setBusy(false);
          setLoading(false);
          return;
        }
        const { data: profileId, error: profileError } = await supabase.rpc(
          "ensure_firebase_profile",
          { p_full_name: user.displayName ?? null },
        );
        if (profileError || typeof profileId !== "string") {
          setSession(null);
          setError(profileError?.message ?? "Could not create a GoShop profile for this Firebase account.");
          setBusy(false);
          setLoading(false);
          return;
        }
        const activeSession = toAppSession(user, profileId);
        if (active) {
          setSession(activeSession);
          setBusy(false);
          await loadWorkspace(activeSession);
          localStorage.removeItem(SIGNUP_DRAFT_KEY);
        }
      } catch (error) {
        if (!active) return;
        setSession(null);
        setError(firebaseErrorMessage(error));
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
    if (session && (supabase || localMode)) void loadWorkspace(session);
  }, [role, session, loadWorkspace, localMode]);

  useEffect(() => {
    if (!session || !supabase) return;
    const channel = supabase
      .channel(`goshop-marketplace-${session.user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "shopping_requests" },
        () => {
          void loadWorkspace(session);
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "quotes" },
        () => {
          void loadWorkspace(session);
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => {
          void loadWorkspace(session);
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "order_events" },
        () => {
          void loadWorkspace(session);
        },
      )
      .subscribe();
    return () => {
      void supabase?.removeChannel(channel);
    };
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
    if (!isConfigured) {
      setError("GoShop account services are not connected yet. Add the Supabase project URL and publishable key first.");
      return;
    }
    if (!firebaseConfigured || !firebaseAuth) {
      setError("Firebase is not configured for this GoShop app yet.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await signInWithEmailAndPassword(firebaseAuth, authEmail.trim(), authPassword);
      setSignupNotice("");
    } catch (error) {
      setError(firebaseErrorMessage(error));
      setBusy(false);
    }
  }

  async function handleGoogleAuth() {
    if (!isConfigured) {
      setError("GoShop account services are not connected yet. Add the Supabase project URL and publishable key first.");
      return;
    }
    if (!firebaseConfigured || !firebaseAuth) {
      setError("Firebase is not configured for this GoShop app yet.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await signInWithPopup(firebaseAuth, new GoogleAuthProvider());
      setSignupNotice("");
    } catch (error) {
      setBusy(false);
      setError(firebaseErrorMessage(error));
    }
  }

  async function sendPasswordReset() {
    if (!firebaseAuth) {
      setError("Firebase is not configured for this GoShop app yet.");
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
      setSignupNotice("If an account exists for that address, a password reset link is on its way.");
    } catch (error) {
      setError(firebaseErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function completePasswordReset(password: string) {
    if (!firebaseAuth || !passwordResetCode) {
      setError("This password reset link is invalid or has expired. Request a new one.");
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
    if (!isConfigured) {
      setError("GoShop account services are not connected yet. Add the Supabase project URL and publishable key before creating an account.");
      return;
    }
    if (!firebaseConfigured || !firebaseAuth) {
      setError("Firebase is not configured for this GoShop app yet.");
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
    try {
      const credential = await createUserWithEmailAndPassword(
        firebaseAuth,
        draft.email.trim(),
        draft.password,
      );
      await updateProfile(credential.user, { displayName: fullName });
      setSignupNotice("Account created. Opening your GoShop workspace…");
    } catch (error) {
      localStorage.removeItem(SIGNUP_DRAFT_KEY);
      setError(firebaseErrorMessage(error));
      setBusy(false);
    }
  }

  async function createHousehold(e: FormEvent) {
    e.preventDefault();
    if (!supabase && localMode) {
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
    if (!supabase) return;
    setBusy(true);
    setError("");
    const { error: createError } = await supabase.rpc("create_household", {
      p_name: householdName,
      p_address: address,
      p_service_area: householdServiceArea,
      p_family_size: Number(familySize),
    });
    setBusy(false);
    if (createError) setError(createError.message);
    else if (session) {
      setSetupState("ready");
      await loadWorkspace(session);
    }
  }

  async function registerVendor(e: FormEvent) {
    e.preventDefault();
    if (!session) return;
    if (!supabase && localMode) {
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
    if (!supabase) return;
    setBusy(true);
    setError("");
    const { error: profileError } = await supabase
      .from("profiles")
      .update({ full_name: vendorContactName, phone: vendorPhone })
      .eq("user_id", session.user.id);
    if (profileError) {
      setBusy(false);
      setError(profileError.message);
      return;
    }
    const { error: insertError } = await supabase
      .from("agent_profiles")
      .insert({
        user_id: session.user.id,
        business_name: businessName,
        agent_type: vendorCategory,
        service_area: serviceArea,
        verification_status: "pending",
      });
    setBusy(false);
    if (insertError) setError(insertError.message);
    else {
      setSetupState("pending-vendor");
      await loadWorkspace(session);
    }
  }

  async function interpretList() {
    if (!supabase && localMode) {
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
    if (!supabase) return;
    setBusy(true);
    setAiMessage("");
    const { data, error: invokeError } = await supabase.functions.invoke(
      "interpret-shopping-list",
      { body: { text: listText } },
    );
    setBusy(false);
    if (invokeError) {
      setAiMessage(
        `AI could not interpret this list: ${invokeError.message}. You can still add items manually.`,
      );
      return;
    }
    const items = (data?.items ?? []) as ParsedItem[];
    setParsedItems(items);
    setAiMessage(data?.note ?? "Review each item before sending your request.");
  }

  async function submitRequest(e: FormEvent) {
    e.preventDefault();
    if (!session || parsedItems.length === 0) return;
    if (!supabase && localMode) {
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
    if (!supabase) return;
    setBusy(true);
    setError("");
    const { error: requestError } = await supabase.rpc(
      "create_shopping_request",
      {
        p_title:
          parsedItems
            .slice(0, 3)
            .map((i) => i.item_name)
            .join(", ") +
          (parsedItems.length > 3 ? ` +${parsedItems.length - 3} items` : ""),
        p_budget_limit: budget ? Number(budget) : null,
        p_raw_input: listText,
        p_ai_parse_note: aiMessage,
        p_items: parsedItems.map((item) => ({
          item_name: item.item_name,
          quantity: item.quantity,
          unit: item.unit,
          preferred_brand: item.preferred_brand ?? null,
          substitution_allowed: item.substitution_allowed ?? false,
        })),
      },
    );
    if (requestError) {
      setBusy(false);
      setError(requestError.message);
      return;
    }
    setComposerOpen(false);
    setListText("");
    setParsedItems([]);
    setBudget("");
    setBusy(false);
    await loadWorkspace(session);
  }

  async function submitQuote(e: FormEvent) {
    e.preventDefault();
    if (!session || !selectedRequest) return;
    if (!supabase && localMode) {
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
    if (!supabase) return;
    setBusy(true);
    setError("");
    const { error: quoteError } = await supabase.rpc("submit_quote", {
      p_request_id: selectedRequest.request_id,
      p_items: (selectedRequest.request_items ?? []).map((item) => ({
        request_item_id: item.request_item_id,
        unit_price: Number(quoteLinePrices[item.request_item_id] || 0),
        availability: quoteUnavailable[item.request_item_id]
          ? "unavailable"
          : "available",
      })),
      p_eta_minutes: Number(quoteEta),
      p_note: quoteMessage.trim() || null,
    });
    setBusy(false);
    if (quoteError) setError(quoteError.message);
    else {
      setSelectedRequest(null);
      setQuoteLinePrices({});
      setQuoteUnavailable({});
      setQuoteEta("");
      setQuoteMessage("");
      await loadWorkspace(session);
    }
  }

  async function acceptQuote(quoteId: string) {
    if (!supabase && localMode) {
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
    if (!supabase) return;
    setBusy(true);
    setError("");
    const { error: acceptError } = await supabase.rpc("accept_quote", {
      p_quote_id: quoteId,
    });
    setBusy(false);
    if (acceptError) setError(acceptError.message);
    else if (session) await loadWorkspace(session);
  }

  async function rejectQuote(quoteId: string, reason: string) {
    const cleanReason = reason.trim();
    if (cleanReason.length < 2 || cleanReason.length > 240) {
      setError("Choose a reason between 2 and 240 characters.");
      return;
    }
    setError("");
    if (!supabase && localMode) {
      const db = readLocalStore();
      const quote = db.quotes.find((item) => item.quote_id === quoteId);
      const request = quote && db.requests.find(
        (item) => item.request_id === quote.request_id,
      );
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
        (item) => item.request_id === request.request_id && item.status === "submitted",
      );
      if (!otherOpenQuotes && request.status === "quoted") {
        request.status = "published";
      }
      writeLocalStore(db);
      await loadWorkspace(localSession);
      return;
    }
    if (!supabase) return;
    setBusy(true);
    const { error: rejectionError } = await supabase.rpc("reject_quote", {
      p_quote_id: quoteId,
      p_reason: cleanReason,
    });
    setBusy(false);
    if (rejectionError) setError(rejectionError.message);
    else if (session) await loadWorkspace(session);
  }

  async function selectPaymentMethod(orderId: string, method: OrderPaymentMethod) {
    setError("");
    if (!supabase && localMode) {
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
    if (!supabase) return;
    setBusy(true);
    const { error: paymentMethodError } = await supabase.rpc(
      "select_order_payment_method",
      { p_order_id: orderId, p_method: method },
    );
    setBusy(false);
    if (paymentMethodError) setError(paymentMethodError.message);
    else if (session) await loadWorkspace(session);
  }

  async function updateOrderStatus(orderId: string, nextStatus: string) {
    if (!supabase && localMode) {
      const db = readLocalStore();
      const order = db.orders.find((item) => item.order_id === orderId);
      if (!order) return;
      order.status = nextStatus;
      order.events = [
        ...(order.events ?? []),
        {
          event_type: nextStatus,
          occurred_at: new Date().toISOString(),
          note: order.status === "shopping" ? "Local preview order status updated." : "",
        },
      ];
      writeLocalStore(db);
      await loadWorkspace(localSession);
      return;
    }
    if (!supabase) return;
    setBusy(true);
    setError("");
    const { error: updateError } = await supabase.rpc("vendor_update_order", {
      p_order_id: orderId,
      p_status: nextStatus,
      p_note: null,
    });
    setBusy(false);
    if (updateError) setError(updateError.message);
    else if (session) await loadWorkspace(session);
  }

  async function requestBasketChange(
    orderId: string,
    items: BasketItem[],
    reason: string,
  ) {
    if (!session) return;
    if (!supabase && localMode) {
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
    if (!supabase) return;
    setBusy(true);
    setError("");
    const { error: changeError } = await supabase.rpc(
      "vendor_request_basket_change",
      {
        p_order_id: orderId,
        p_items: items,
        p_reason: reason.trim(),
      },
    );
    setBusy(false);
    if (changeError) setError(changeError.message);
    else await loadWorkspace(session);
  }

  async function decideBasketChange(changeId: string, approve: boolean) {
    if (!session) return;
    if (!supabase && localMode) {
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
    if (!supabase) return;
    setBusy(true);
    setError("");
    const { error: decisionError } = await supabase.rpc(
      "household_decide_basket_change",
      {
        p_change_id: changeId,
        p_approve: approve,
      },
    );
    setBusy(false);
    if (decisionError) setError(decisionError.message);
    else await loadWorkspace(session);
  }

  async function confirmDelivery(orderId: string, issue?: string) {
    if (!supabase && localMode) {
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
    if (!supabase) return;
    setBusy(true);
    setError("");
    const { error: confirmError } = await supabase.rpc(
      "household_confirm_delivery",
      { p_order_id: orderId, p_issue: issue ?? null },
    );
    setBusy(false);
    if (confirmError) setError(confirmError.message);
    else if (session) await loadWorkspace(session);
  }

  async function verifyVendor(agentId: string, nextStatus: string) {
    if (!supabase && localMode) {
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
    if (!supabase) return;
    setBusy(true);
    setError("");
    const { error: verifyError } = await supabase.rpc("admin_verify_vendor", {
      p_agent_id: agentId,
      p_status: nextStatus,
    });
    setBusy(false);
    if (verifyError) setError(verifyError.message);
    else if (session) await loadWorkspace(session);
  }

  async function resolveDispute(disputeId: string) {
    if (!supabase && localMode) {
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
    if (!supabase) return;
    const resolution = window.prompt("Resolution note for the audit trail");
    if (!resolution?.trim()) return;
    setBusy(true);
    setError("");
    const { error: resolveError } = await supabase.rpc(
      "admin_resolve_dispute",
      { p_dispute_id: disputeId, p_resolution: resolution.trim() },
    );
    setBusy(false);
    if (resolveError) setError(resolveError.message);
    else if (session) await loadWorkspace(session);
  }

  async function signOut() {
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
    goTo("/login");
  }

  return {
    isConfigured,
    accountsConfigured: isConfigured && firebaseConfigured,
    localMode,
    session,
    pathname,
    role,
    setRole,
    tab,
    setTab,
    loading,
    requests,
    quotes,
    vendorName,
    setupState,
    setSetupState,
    orders,
    adminVendors,
    adminDisputes,
    isAdmin,
    hasHousehold,
    hasVendorProfile,
    error,
    setError,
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
    signOut,
    openMarketRequest,
  };
}
