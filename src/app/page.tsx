"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

type Farmer = {
  id: number;
  name: string;
  phone: string;
};

type Collection = {
  id: number;
  farmer_id: number;
  litres: number;
  fat_percent: number;
  collect_date: string;
};

type SortOption = "newest" | "oldest" | "most-litres" | "least-litres" | "highest-fat";

const PAGE_SIZE = 5;

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");

  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);

  const [farmerName, setFarmerName] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedFarmer, setSelectedFarmer] = useState("");
  const [litres, setLitres] = useState("");
  const [fatPercent, setFatPercent] = useState("");
  const [collectDate, setCollectDate] = useState("");

  const [farmerSearch, setFarmerSearch] = useState("");
  const [collectionSort, setCollectionSort] = useState<SortOption>("newest");
  const [currentPage, setCurrentPage] = useState(1);
  const [viewFarmer, setViewFarmer] = useState<Farmer | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const farmersResponse = await fetch(`${API_BASE_URL}/api/farmers/`);
      if (!farmersResponse.ok) {
        throw new Error("Could not load farmers from Django.");
      }
      const farmersData: Farmer[] = await farmersResponse.json();
      setFarmers(farmersData);

     const collectionsResponse = await fetch(`${API_BASE_URL}/api/collections/`);
      if (!collectionsResponse.ok) {
        throw new Error("Could not load collections from Django.");
      }
      const collectionsData = await collectionsResponse.json();
      const formattedCollections: Collection[] = collectionsData.map(
        (item: {
          id: number;
          farmer: number;
          litres: string | number;
          fat_percent: string | number;
          collect_date: string;
        }) => ({
          id: item.id,
          farmer_id: Number(item.farmer),
          litres: Number(item.litres),
          fat_percent: Number(item.fat_percent),
          collect_date: item.collect_date,
        })
      );
      setCollections(formattedCollections);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load DairyTrack data.");
    } finally {
      setLoading(false);
    }
  }

  // Set the date after the page loads in the browser.
  useEffect(() => {
    const now = new Date();
const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
setCollectDate(localToday);
  }, []);

  // Check whether a clerk is signed in.
  useEffect(() => {
    let mounted = true;

    async function checkLogin() {
      const { data } = await supabase.auth.getSession();

      if (!mounted) return;

      const currentUser = data.session?.user ?? null;
      setUser(currentUser);

      if (currentUser) {
        await loadData();
      } else {
        setLoading(false);
      }

      setAuthLoading(false);
    }

    void checkLogin();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;

      const currentUser = session?.user ?? null;
      setUser(currentUser);

      if (!currentUser) {
        setFarmers([]);
        setCollections([]);
        setViewFarmer(null);
        setLoading(false);
      } else {
        void loadData();
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setAuthLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      setError("Login failed: " + error.message);
      setAuthLoading(false);
    } else {
      setPassword("");
      setSuccess("You have signed in successfully.");
      setAuthLoading(false);
    }
  }

  async function signup(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (password.length < 6) {
      setError("Your password must contain at least 6 characters.");
      return;
    }

    setAuthLoading(true);

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });

    if (error) {
      setError("Account creation failed: " + error.message);
    } else {
      setPassword("");
      if (data.session) {
        setSuccess("Your account has been created. You are now signed in.");
      } else {
        setSuccess("Account created. Check your email for a confirmation link, then return here to sign in.");
        setAuthMode("login");
      }
    }

    setAuthLoading(false);
  }

  async function logout() {
    setError("");
    setSuccess("");

    const { error } = await supabase.auth.signOut();

    if (error) {
      setError("Could not log out: " + error.message);
    } else {
      setSuccess("You have logged out.");
    }
  }

  async function registerFarmer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!farmerName.trim() || !phone.trim()) {
      setError("Please enter the farmer's name and phone number.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/farmers/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: farmerName.trim(), phone: phone.trim() }),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof result === "object" ? JSON.stringify(result) : "Could not register farmer."
        );
      }

      const newFarmer: Farmer = result;
      setFarmers((old) => [...old, newFarmer].sort((a, b) => a.name.localeCompare(b.name)));
      setFarmerName("");
      setPhone("");
      setSuccess("Farmer registered successfully.");
    } catch (err) {
      setError(err instanceof Error ? "Could not register farmer: " + err.message : "Could not register farmer.");
    } finally {
      setSaving(false);
    }
  }

  async function recordCollection(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const amount = Number(litres);
    const fat = Number(fatPercent);

    if (!selectedFarmer) {
      setError("Please select a farmer.");
      return;
    }
    if (!litres || !Number.isFinite(amount) || amount <= 0 || amount > 100) {
      setError("Litres must be greater than 0 and not more than 100.");
      return;
    }
    if (!fatPercent || !Number.isFinite(fat) || fat < 0 || fat > 100) {
      setError("Fat percentage must be between 0 and 100.");
      return;
    }
    if (!collectDate) {
      setError("Please select a collection date.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/collections/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          farmer: Number(selectedFarmer),
          litres: amount,
          fat_percent: fat,
          collect_date: collectDate,
        }),
      });

      const result = await response.json();
      if (!response.ok) {
        const message = result?.litres || result?.detail || "The server could not save this collection.";
        throw new Error(typeof message === "string" ? message : JSON.stringify(message));
      }

      const newCollection: Collection = {
        id: result.id,
        farmer_id: Number(result.farmer),
        litres: Number(result.litres),
        fat_percent: Number(result.fat_percent),
        collect_date: result.collect_date,
      };
      setCollections((old) => [newCollection, ...old]);
      setSelectedFarmer("");
      setLitres("");
      setFatPercent("");
      const now = new Date();
      const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      setCollectDate(localToday);
      setSuccess("Milk collection saved successfully.");
    } catch (err) {
      setError(err instanceof Error ? "Could not save collection: " + err.message : "Could not save collection.");
    } finally {
      setSaving(false);
    }
  }

  // Search farmers by name or phone number.
  const filteredFarmers = useMemo(() => {
    const search = farmerSearch.toLowerCase().trim();

    return farmers.filter(
      (farmer) =>
        farmer.name.toLowerCase().includes(search) ||
        farmer.phone.toLowerCase().includes(search)
    );
  }, [farmers, farmerSearch]);

  // Sort the collection records.
  const sortedCollections = useMemo(() => {
    const result = [...collections];

    switch (collectionSort) {
      case "oldest":
        return result.sort(
          (a, b) =>
            a.collect_date.localeCompare(b.collect_date) || a.id - b.id
        );
      case "most-litres":
        return result.sort((a, b) => Number(b.litres) - Number(a.litres));
      case "least-litres":
        return result.sort((a, b) => Number(a.litres) - Number(b.litres));
      case "highest-fat":
        return result.sort(
          (a, b) => Number(b.fat_percent) - Number(a.fat_percent)
        );
      case "newest":
      default:
        return result.sort(
          (a, b) =>
            b.collect_date.localeCompare(a.collect_date) || b.id - a.id
        );
    }
  }, [collections, collectionSort]);

  const totalPages = Math.max(1, Math.ceil(sortedCollections.length / PAGE_SIZE));

  const paginatedCollections = sortedCollections.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const [currentDate, setCurrentDate] = useState("");
  const [weeklyActivity, setWeeklyActivity] = useState<
    { label: string; date: string; litres: number }[]
  >([]);

  useEffect(() => {
    const now = new Date();
    const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    setCurrentDate(todayKey);

    const activity = Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (6 - index));
      const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      const litresForDay = collections
        .filter((collection) => collection.collect_date === dateKey)
        .reduce((sum, collection) => sum + Number(collection.litres), 0);

      return {
        label: date.toLocaleDateString("en", { weekday: "short" }),
        date: dateKey,
        litres: litresForDay,
      };
    });
    setWeeklyActivity(activity);
  }, [collections]);

  const todayTotal = currentDate
    ? collections
        .filter((c) => c.collect_date === currentDate)
        .reduce((sum, c) => sum + Number(c.litres), 0)
    : 0;

  const totalLitres = collections.reduce(
    (sum, c) => sum + Number(c.litres),
    0
  );

  const weeklyMaximum = Math.max(...weeklyActivity.map((day) => day.litres), 1);
  const averageDelivery = collections.length
    ? totalLitres / collections.length
    : 0;

  const farmerCollections = viewFarmer
    ? collections.filter((c) => c.farmer_id === viewFarmer.id)
    : [];

  // Show a loading screen while checking the login.
  if (authLoading) {
    return (
      <main className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl p-8 shadow-sm text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-100 border-t-blue-900 mx-auto mb-4" />
          <p className="font-semibold text-slate-700">Checking your account...</p>
        </div>
      </main>
    );
  }

  // LOGIN PAGE
  if (!user) {
    return (
      <main className="min-h-screen bg-[#eef4f1] p-4 md:p-7 flex items-center justify-center">
        <div className="w-full max-w-6xl overflow-hidden rounded-[2rem] bg-white shadow-2xl shadow-slate-300/60 ring-1 ring-slate-200 lg:grid lg:grid-cols-2">
          <section className="relative min-h-[300px] overflow-hidden bg-emerald-950 text-white md:min-h-[390px] lg:min-h-[700px]">
            <img
              src="/dairytrack-rwanda-farm.png"
              alt="Rwandan dairy farmer standing with a cow on a green farm"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#082f2a]/95 via-[#082f2a]/35 to-[#082f2a]/10" />
            <div className="relative z-10 flex h-full min-h-[300px] flex-col justify-between p-7 md:min-h-[390px] md:p-10 lg:min-h-[700px] lg:p-12">
              <div className="inline-flex w-fit items-center gap-3 rounded-2xl border border-white/25 bg-white/15 px-4 py-3 backdrop-blur-md">
                <span className="text-3xl">🥛</span>
                <div>
                  <p className="text-lg font-extrabold tracking-wide">DairyTrack</p>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-emerald-100">Made for dairy centres</p>
                </div>
              </div>
              <div className="max-w-lg pb-2">
                <span className="inline-flex rounded-full border border-emerald-200/40 bg-emerald-300/15 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-emerald-100 backdrop-blur">
                  Rwanda • Dairy Agriculture
                </span>
                <h1 className="mt-5 text-3xl font-black leading-tight tracking-tight sm:text-4xl lg:text-5xl">
                  Better records.<br />Stronger dairy communities.
                </h1>
                <p className="mt-4 max-w-md text-sm leading-7 text-white/90 md:text-base">
                  A simple digital workspace to register farmers, record milk deliveries and follow the daily activity of your collection centre.
                </p>
                <div className="mt-7 flex flex-wrap gap-3 text-xs font-semibold text-white/95">
                  <span className="rounded-full bg-white/15 px-3 py-2 backdrop-blur">✓ Farmer records</span>
                  <span className="rounded-full bg-white/15 px-3 py-2 backdrop-blur">✓ Milk tracking</span>
                  <span className="rounded-full bg-white/15 px-3 py-2 backdrop-blur">✓ Centre insights</span>
                </div>
              </div>
            </div>
          </section>

          <section className="flex items-center justify-center px-6 py-9 sm:px-10 lg:px-12 lg:py-14">
            <div className="w-full max-w-md">
              <div className="mb-8">
                <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-emerald-700">
                  {authMode === "login" ? "Welcome back" : "Join DairyTrack"}
                </p>
                <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-900">
                  {authMode === "login" ? "Sign in to your centre" : "Create your account"}
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {authMode === "login"
                    ? "Enter your details below to continue to your milk collection dashboard."
                    : "Set up your account to start managing your dairy collection records."}
                </p>
              </div>

              {error && (
                <div role="alert" className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  {error}
                </div>
              )}
              {success && (
                <div role="status" className="mb-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                  {success}
                </div>
              )}

              <form onSubmit={authMode === "login" ? login : signup} className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-bold text-slate-700">Email address</label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:ring-4 focus:ring-emerald-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold text-slate-700">Password</label>
                  <input
                    required
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete={authMode === "login" ? "current-password" : "new-password"}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:ring-4 focus:ring-emerald-100"
                  />
                  {authMode === "signup" && (
                    <p className="mt-2 text-xs text-slate-500">Use at least 6 characters.</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="group flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-800 to-emerald-600 px-5 py-4 font-extrabold text-white shadow-lg shadow-emerald-900/20 transition hover:-translate-y-0.5 hover:from-emerald-900 hover:to-emerald-700 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {authLoading
                    ? (authMode === "login" ? "Signing in..." : "Creating account...")
                    : (authMode === "login" ? "Sign In to DairyTrack" : "Create My Account")}
                  {!authLoading && <span className="transition group-hover:translate-x-1">→</span>}
                </button>
              </form>

              <div className="my-7 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Secure access</span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <p className="text-center text-sm text-slate-600">
                {authMode === "login" ? "New to DairyTrack?" : "Already have an account?"}{" "}
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode(authMode === "login" ? "signup" : "login");
                    setError("");
                    setSuccess("");
                  }}
                  className="font-extrabold text-emerald-800 underline decoration-emerald-300 decoration-2 underline-offset-4 hover:text-emerald-950"
                >
                  {authMode === "login" ? "Create an account" : "Sign in instead"}
                </button>
              </p>
              <p className="mt-6 text-center text-xs leading-5 text-slate-400">
                If email confirmation is enabled, confirm your email before signing in.
              </p>
              <p className="mt-8 text-center text-[11px] font-medium text-slate-400">© 2026 DairyTrack • Milk Collection Centre Tracker</p>
            </div>
          </section>
        </div>
      </main>
    );
  }

  // MAIN DASHBOARD
  return (
    <main className="min-h-screen bg-gradient-to-br from-[#f4f8f6] via-slate-50 to-[#eaf2ef] text-slate-800">

      {/* NAVIGATION */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-5 py-4 flex flex-wrap justify-between items-center gap-3">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-emerald-800 to-blue-950 text-white rounded-2xl p-3 text-2xl shadow-lg shadow-emerald-900/15">
              🥛
            </div>
            <div>
              <h1 className="font-bold text-xl text-blue-950">DairyTrack</h1>
              <p className="text-xs text-slate-500">
                Rwanda Milk Collection Management
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <span className="hidden sm:inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Centre workspace
            </span>
            <span className="text-sm text-slate-600">
              {user.email}
            </span>
            <button
              type="button"
              onClick={() => void loadData()}
              disabled={loading}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-blue-950 hover:bg-blue-50 disabled:opacity-50"
              title="Refresh dashboard data"
            >
              {loading ? "Refreshing..." : "↻ Refresh"}
            </button>
            <button
              onClick={logout}
              className="rounded-xl bg-blue-950 text-white px-4 py-2 text-sm font-semibold hover:bg-blue-900"
            >
              Log Out
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-5 py-8">

        {/* HERO */}
        <section className="relative overflow-hidden rounded-[2rem] bg-blue-950 text-white mb-10 min-h-[380px] flex items-center shadow-2xl shadow-blue-950/15 ring-1 ring-white/40">
          <img
            src="/dairytrack-rwanda-farm.png"
            alt="Rwandan dairy farmer standing with a cow on a green farm"
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-blue-950/95 via-blue-950/65 to-transparent" />
          <div className="relative z-10 p-8 md:p-14 max-w-3xl">
            <p className="text-blue-200 font-semibold uppercase tracking-widest text-sm">
              Rwanda • Dairy Agriculture
            </p>
            <h2 className="text-3xl md:text-5xl font-bold mt-4 leading-tight">
              Milk Collection Centre Tracker
            </h2>
            <p className="mt-5 text-blue-50 text-lg">
              Manage farmers, record daily milk deliveries and monitor
              collection activities in one place.
            </p>
            <a
              href="#record"
              className="inline-block mt-7 rounded-xl bg-white text-blue-950 font-bold px-6 py-3 hover:bg-blue-50"
            >
              Record Milk Collection →
            </a>
          </div>
        </section>

        {/* ALERTS */}
        {error && (
          <div role="alert" className="mb-5 rounded-xl bg-red-50 border border-red-200 p-4 text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div role="status" className="mb-5 rounded-xl bg-green-50 border border-green-200 p-4 text-green-800">
            ✓ {success}
          </div>
        )}

        {/* DASHBOARD CARDS */}
        <section className="mb-10">
          <div className="mb-6">
            <p className="text-blue-800 font-semibold text-sm uppercase tracking-wider">
              Overview
            </p>
            <h2 className="text-2xl font-bold text-blue-950 mt-1">
              Dashboard
            </h2>
            <p className="text-slate-500 mt-1">
              Monitor your collection centre activities.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white rounded-2xl border border-slate-200 border-t-4 border-t-blue-700 p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
              <p className="text-slate-500 font-medium">👩🏽‍🌾 Total Farmers</p>
              <p className="text-4xl font-bold mt-4 text-blue-950">{farmers.length}</p>
              <p className="text-sm text-slate-400 mt-2">Registered suppliers</p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 border-t-4 border-t-emerald-500 p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
              <p className="text-slate-500 font-medium">🥛 Milk Collected Today</p>
              <p className="text-4xl font-bold mt-4 text-blue-950">{todayTotal.toFixed(2)} L</p>
              <p className="text-sm text-slate-400 mt-2">Today's milk volume</p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 border-t-4 border-t-amber-500 p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
              <p className="text-slate-500 font-medium">🧾 Total Collections</p>
              <p className="text-4xl font-bold mt-4 text-blue-950">{collections.length}</p>
              <p className="text-sm text-slate-400 mt-2">Recorded deliveries</p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 border-t-4 border-t-indigo-500 p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
              <p className="text-slate-500 font-medium">📊 Total Milk Volume</p>
              <p className="text-4xl font-bold mt-4 text-blue-950">{totalLitres.toFixed(2)} L</p>
              <p className="text-sm text-slate-400 mt-2">All recorded milk</p>
            </div>
          </div>
        </section>

        {/* WEEKLY COLLECTION INSIGHTS */}
        <section className="mb-10 grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Collection pulse</p>
                <h2 className="mt-1 text-xl font-bold text-blue-950">Last 7 days</h2>
                <p className="mt-1 text-sm text-slate-500">Daily milk volume from saved collection records</p>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">Weekly overview</span>
            </div>

            <div className="flex h-44 items-end justify-between gap-2 sm:gap-4">
              {weeklyActivity.map((day) => (
                <div key={day.date} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <span className="text-[10px] font-semibold text-slate-500 sm:text-xs">
                    {day.litres > 0 ? `${day.litres.toFixed(1)}L` : "—"}
                  </span>
                  <div className="flex h-32 w-full items-end overflow-hidden rounded-t-lg bg-slate-100">
                    <div
                      className="w-full rounded-t-lg bg-gradient-to-t from-blue-950 to-emerald-500 transition-all duration-500"
                      style={{ height: `${day.litres > 0 ? Math.max((day.litres / weeklyMaximum) * 100, 6) : 0}%` }}
                      title={`${day.date}: ${day.litres.toFixed(2)} litres`}
                    />
                  </div>
                  <span className="text-xs font-medium text-slate-500">{day.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-blue-950 via-blue-900 to-emerald-900 p-6 text-white shadow-sm">
            <p className="text-xs font-bold uppercase tracking-widest text-blue-200">Centre insight</p>
            <h2 className="mt-2 text-xl font-bold">Small steps, better records.</h2>
            <p className="mt-2 text-sm leading-6 text-blue-100">
              Keep every delivery recorded to build a clear picture of your centre's daily activity.
            </p>
            <div className="mt-6 border-t border-white/20 pt-5">
              <p className="text-sm text-blue-200">Average delivery</p>
              <p className="mt-1 text-3xl font-bold">{averageDelivery.toFixed(2)} <span className="text-base font-medium text-blue-200">L</span></p>
              <p className="mt-2 text-xs text-blue-200">Calculated across {collections.length} saved {collections.length === 1 ? "record" : "records"}</p>
            </div>
            <a href="#record" className="mt-6 inline-flex items-center rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-blue-950 transition hover:bg-blue-50">
              + Add a collection
            </a>
          </div>
        </section>

        {/* FORMS */}
        <section className="grid lg:grid-cols-2 gap-6 mb-10">

          {/* REGISTER FARMER */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="mb-6">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-2xl">👩🏽‍🌾</span>
              <h2 className="text-xl font-bold mt-3 text-blue-950">
                Register a Farmer
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Add a new milk supplier to your centre.
              </p>
            </div>

            <form onSubmit={registerFarmer} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-2">Farmer Name</label>
                <input
                  required
                  value={farmerName}
                  onChange={(e) => setFarmerName(e.target.value)}
                  placeholder="Enter farmer name"
                  className="w-full rounded-xl border border-slate-300 p-3 outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Phone Number</label>
                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Enter phone number"
                  className="w-full rounded-xl border border-slate-300 p-3 outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <button
                disabled={saving}
                className="w-full rounded-xl bg-blue-950 p-3 text-white font-bold hover:bg-blue-900 disabled:opacity-50"
              >
                {saving ? "Saving..." : "+ Register Farmer"}
              </button>
            </form>
          </div>

          {/* RECORD COLLECTION */}
          <div id="record" className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="mb-6">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-2xl">🥛</span>
              <h2 className="text-xl font-bold mt-3 text-blue-950">
                Record Milk Collection
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Record a farmer's daily milk delivery.
              </p>
            </div>

            <form onSubmit={recordCollection} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-2">Select Farmer</label>
                <select
                  required
                  value={selectedFarmer}
                  onChange={(e) => setSelectedFarmer(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-3 bg-white"
                >
                  <option value="">Choose a farmer</option>
                  {farmers.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} - {f.phone}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold mb-2">Litres</label>
                  <input
                    required
                    type="number"
                    min="0.01"
                    max="100"
                    step="0.01"
                    value={litres}
                    onChange={(e) => setLitres(e.target.value)}
                    placeholder="e.g. 15"
                    className="w-full rounded-xl border border-slate-300 p-3"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2">Fat %</label>
                  <input
                    required
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={fatPercent}
                    onChange={(e) => setFatPercent(e.target.value)}
                    placeholder="e.g. 4"
                    className="w-full rounded-xl border border-slate-300 p-3"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Collection Date</label>
                <input
                  required
                  type="date"
                  value={collectDate}
                  onChange={(e) => setCollectDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-3"
                />
              </div>

              <button
                disabled={saving || loading || farmers.length === 0}
                className="w-full rounded-xl bg-blue-950 p-3 text-white font-bold hover:bg-blue-900 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Milk Collection"}
              </button>

              {farmers.length === 0 && !loading && (
                <p className="text-sm text-amber-700">
                  Register a farmer before recording a milk collection.
                </p>
              )}
            </form>
          </div>
        </section>

        {/* FARMERS TABLE WITH SEARCH AND DETAILS */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm mb-8 overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <h2 className="text-xl font-bold text-blue-950">Registered Farmers</h2>
            <p className="text-sm text-slate-500 mt-1">Search and view your milk suppliers.</p>

            <input
              type="search"
              value={farmerSearch}
              onChange={(e) => setFarmerSearch(e.target.value)}
              placeholder="Search by farmer name or phone..."
              className="mt-4 w-full md:max-w-md rounded-xl border border-slate-300 p-3 outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>

          {loading ? (
            <div className="p-8 text-center text-slate-500">
              <div className="animate-spin rounded-full h-8 w-8 border-4 border-blue-100 border-t-blue-900 mx-auto mb-3" />
              Loading farmers...
            </div>
          ) : filteredFarmers.length === 0 ? (
            <div className="p-8 text-center">
              <p className="font-semibold text-slate-700">
                {farmers.length === 0 ? "No farmers registered yet." : "No farmers match your search."}
              </p>
              <p className="text-sm text-slate-500 mt-1">
                {farmers.length === 0 ? "Use the form above to register your first farmer." : "Try another name or phone number."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-600 text-sm">
                  <tr>
                    <th className="p-4">Farmer Name</th>
                    <th className="p-4">Phone Number</th>
                    <th className="p-4">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredFarmers.map((f) => (
                    <tr key={f.id} className="border-t border-slate-100 hover:bg-blue-50">
                      <td className="p-4 font-medium">{f.name}</td>
                      <td className="p-4 whitespace-nowrap">{f.phone}</td>
                      <td className="p-4">
                        <button
                          onClick={() => setViewFarmer(f)}
                          className="rounded-lg bg-blue-50 text-blue-900 px-3 py-2 text-sm font-semibold hover:bg-blue-100"
                        >
                          View details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* FARMER DETAILS */}
        {viewFarmer && (
          <section className="bg-white rounded-2xl border border-blue-200 shadow-sm mb-8 overflow-hidden">
            <div className="p-6 bg-blue-950 text-white flex flex-wrap justify-between items-center gap-3">
              <div>
                <p className="text-blue-200 text-sm">Farmer details</p>
                <h2 className="text-2xl font-bold">{viewFarmer.name}</h2>
              </div>
              <button
                onClick={() => setViewFarmer(null)}
                className="rounded-lg bg-white text-blue-950 px-4 py-2 text-sm font-semibold"
              >
                Close details
              </button>
            </div>

            <div className="p-6 grid sm:grid-cols-3 gap-4">
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Farmer ID</p>
                <p className="font-bold text-lg">{viewFarmer.id}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Phone number</p>
                <p className="font-bold text-lg">{viewFarmer.phone}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Total deliveries</p>
                <p className="font-bold text-lg">{farmerCollections.length}</p>
              </div>
            </div>

            <div className="px-6 pb-6">
              <h3 className="font-bold text-blue-950 mb-3">Milk delivery history</h3>
              {farmerCollections.length === 0 ? (
                <p className="text-sm text-slate-500">
                  This farmer has no milk collection records yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="p-3">Date</th>
                        <th className="p-3">Litres</th>
                        <th className="p-3">Fat %</th>
                      </tr>
                    </thead>
                    <tbody>
                      {farmerCollections.map((c) => (
                        <tr key={c.id} className="border-t border-slate-100">
                          <td className="p-3">{c.collect_date}</td>
                          <td className="p-3">{Number(c.litres).toFixed(2)} L</td>
                          <td className="p-3">{Number(c.fat_percent).toFixed(2)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {/* COLLECTION TABLE WITH SORTING AND PAGINATION */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm mb-10 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex flex-wrap justify-between items-end gap-4">
            <div>
              <h2 className="text-xl font-bold text-blue-950">Milk Collection Records</h2>
              <p className="text-sm text-slate-500 mt-1">Sort and browse daily delivery history.</p>
            </div>

            <div className="w-full sm:w-auto">
              <label className="block text-sm font-semibold mb-2">Sort records</label>
              <select
                value={collectionSort}
                onChange={(e) => {
                  setCollectionSort(e.target.value as SortOption);
                  setCurrentPage(1);
                }}
                className="w-full sm:w-56 rounded-xl border border-slate-300 p-3 bg-white"
              >
                <option value="newest">Newest date first</option>
                <option value="oldest">Oldest date first</option>
                <option value="most-litres">Most litres first</option>
                <option value="least-litres">Least litres first</option>
                <option value="highest-fat">Highest fat percentage</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="p-8 text-center text-slate-500">
              <div className="animate-spin rounded-full h-8 w-8 border-4 border-blue-100 border-t-blue-900 mx-auto mb-3" />
              Loading collection records...
            </div>
          ) : sortedCollections.length === 0 ? (
            <div className="p-8 text-center">
              <p className="font-semibold text-slate-700">No milk collections recorded yet.</p>
              <p className="text-sm text-slate-500 mt-1">
                Use the collection form above to record a delivery.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-slate-600 text-sm">
                    <tr>
                      <th className="p-4">Farmer</th>
                      <th className="p-4">Litres</th>
                      <th className="p-4">Fat %</th>
                      <th className="p-4">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedCollections.map((c) => {
                      const farmer = farmers.find((f) => f.id === c.farmer_id);

                      return (
                        <tr key={c.id} className="border-t border-slate-100 hover:bg-blue-50">
                          <td className="p-4 font-medium">
                            {farmer?.name || "Unknown farmer"}
                          </td>
                          <td className="p-4 whitespace-nowrap">
                            {Number(c.litres).toFixed(2)} L
                          </td>
                          <td className="p-4 whitespace-nowrap">
                            {Number(c.fat_percent).toFixed(2)}%
                          </td>
                          <td className="p-4 whitespace-nowrap">{c.collect_date}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* PAGINATION */}
              <div className="p-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-500">
                  Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                  {Math.min(currentPage * PAGE_SIZE, sortedCollections.length)} of{" "}
                  {sortedCollections.length} records
                </p>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                    disabled={currentPage === 1}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold disabled:opacity-40 hover:bg-slate-50"
                  >
                    Previous
                  </button>

                  <span className="text-sm font-semibold text-blue-950">
                    Page {currentPage} of {totalPages}
                  </span>

                  <button
                    onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                    disabled={currentPage === totalPages}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold disabled:opacity-40 hover:bg-slate-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>

        {/* RWANDAN DAIRY PHOTOS */}
        <section className="mb-10">
          <div className="mb-5">
            <p className="text-sm uppercase tracking-wider text-blue-800 font-semibold">
              Our dairy community
            </p>
            <h2 className="text-2xl font-bold text-blue-950 mt-1">
              Supporting Rwanda's Dairy Farmers
            </h2>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            <div className="rounded-2xl overflow-hidden bg-white shadow-sm border border-slate-200">
              <img
                src="/dairytrack-rwanda-farm.png"
                alt="Rwandan dairy farmer standing with a cow on a green farm"
                className="w-full h-64 object-cover"
              />
              <div className="p-5">
                <h3 className="font-bold text-lg text-blue-950">Traditional Dairy Farming</h3>
                <p className="text-slate-500 text-sm mt-2">
                  Supporting farmers and improving milk collection practices.
                </p>
              </div>
            </div>

            <div className="rounded-2xl overflow-hidden bg-white shadow-sm border border-slate-200">
              <img
                src="https://commons.wikimedia.org/wiki/Special:FilePath/Kubuganiza_amata.jpg"
                alt="Traditional milk preparation in Rwanda"
                className="w-full h-64 object-cover"
              />
              <div className="p-5">
                <h3 className="font-bold text-lg text-blue-950">Milk Quality and Preparation</h3>
                <p className="text-slate-500 text-sm mt-2">
                  Keeping milk records organized and supporting quality dairy products.
                </p>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-500 mt-4">
            
            {" "}
            <a
              href="https://commons.wikimedia.org/wiki/File:Gukama_inka.jpg"
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              
            </a>
            {" · "}
            <a
              href="https://commons.wikimedia.org/wiki/File:Kubuganiza_amata.jpg"
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              
            </a>
          </p>
        </section>
      </div>

      {/* FOOTER */}
      <footer className="bg-blue-950 text-white mt-12">
        <div className="max-w-7xl mx-auto px-5 py-10">
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <h2 className="text-2xl font-bold">DairyTrack</h2>
              <p className="text-blue-200 mt-3 max-w-md">
                Milk Collection Centre Tracker — a digital solution for
                managing farmers and daily milk deliveries in Rwanda.
              </p>
            </div>

            <div>
              <h3 className="font-bold text-lg mb-3">Student Information</h3>
              <p className="text-blue-100">Name: Gisubizo Sandrine</p>
              <p className="text-blue-100">Registration Number: 223020183</p>
              <p className="text-blue-100">School of Business</p>
              <p className="text-blue-100">
                Department of Business and Information Technology
              </p>
            </div>
          </div>

          <div className="border-t border-blue-800 mt-8 pt-5 text-center text-sm text-blue-200">
            © 2026 Milk Collection Centre Tracker. All rights reserved.
          </div>
        </div>
      </footer>
    </main>
  );
}