"use client";

import { useEffect, useState, FormEvent } from "react";
import type { EventRecord, MemoryRecord } from "@/types/booth";
import { AudioPreview } from "@/components/AudioPreview";
import { SafeImage } from "@/components/SafeImage";

export default function AdminPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pin, setPin] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loading, setLoading] = useState(false);

  const [events, setEvents] = useState<EventRecord[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<EventRecord | null>(null);
  const [memories, setMemories] = useState<MemoryRecord[]>([]);
  const [filter, setFilter] = useState<"all" | "approved" | "hidden">("all");

  useEffect(() => {
    checkSession();
  }, []);

  async function checkSession() {
    try {
      const res = await fetch("/api/admin/session");
      const data = await res.json();
      setIsAuthenticated(!!data.authenticated);
      if (data.authenticated) {
        await loadData();
      }
    } catch {
      setIsAuthenticated(false);
    } finally {
      setAuthChecked(true);
    }
  }

  async function loadData(slug?: string) {
    setLoading(true);
    try {
      const url = slug ? `/api/admin/moderate?slug=${encodeURIComponent(slug)}` : "/api/admin/moderate";
      const res = await fetch(url);
      if (res.status === 401) {
        setIsAuthenticated(false);
        return;
      }
      const data = await res.json();
      if (res.ok) {
        setEvents(data.events || []);
        setSelectedEvent(data.selectedEvent || null);
        setMemories(data.memories || []);
      } else {
        alert(data.error || "Gagal memuat data.");
      }
    } catch (err) {
      alert("Terjadi kesalahan jaringan.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setLoginError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const data = await res.json();
      if (res.ok) {
        setIsAuthenticated(true);
        await loadData();
      } else {
        setLoginError(data.error || "Login gagal.");
      }
    } catch (err) {
      setLoginError("Terjadi kesalahan jaringan.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    setLoading(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
      setIsAuthenticated(false);
      setPin("");
      setEvents([]);
      setSelectedEvent(null);
      setMemories([]);
    } finally {
      setLoading(false);
    }
  }

  async function handleModerate(memoryId: string, action: "hide" | "unhide" | "delete") {
    if (!selectedEvent) return;
    if (action === "delete" && !confirm("Yakin ingin menghapus kenangan ini? Aksi ini tidak dapat dibatalkan.")) {
      return;
    }

    try {
      const res = await fetch("/api/admin/moderate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, eventSlug: selectedEvent.slug, memoryId }),
      });
      const data = await res.json();
      if (res.ok) {
        if (action === "delete") {
          setMemories((prev) => prev.filter((m) => m.id !== memoryId));
        } else {
          setMemories((prev) =>
            prev.map((m) => (m.id === memoryId ? { ...m, isApproved: action === "unhide" } : m))
          );
        }
      } else {
        alert(data.error || `Gagal melakukan aksi ${action}.`);
      }
    } catch (err) {
      alert("Terjadi kesalahan jaringan.");
    }
  }

  if (!authChecked) {
    return <div className="min-h-screen flex items-center justify-center">Memuat...</div>;
  }

  if (!isAuthenticated) {
    return (
      <main className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-lg max-w-sm w-full">
          <h1 className="text-xl font-bold text-center mb-2">Panel Admin</h1>
          <p className="text-sm text-gray-500 text-center mb-6">Virtual Photobooth</p>
          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">PIN Admin</label>
              <input
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="w-full border border-gray-300 rounded-lg p-3 text-center tracking-[0.5em] focus:ring-2 focus:ring-black outline-none"
                placeholder="••••••••"
                maxLength={32}
                required
                autoFocus
              />
            </div>
            {loginError && <p className="text-sm text-red-600 text-center">{loginError}</p>}
            <button
              type="submit"
              disabled={loading || !pin}
              className="w-full bg-black text-white py-3 rounded-lg font-semibold hover:bg-gray-800 disabled:opacity-50"
            >
              {loading ? "Memproses..." : "Masuk"}
            </button>
          </form>
        </div>
      </main>
    );
  }

  const filteredMemories = memories.filter((m) => {
    if (filter === "approved") return m.isApproved;
    if (filter === "hidden") return !m.isApproved;
    return true;
  });

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900 pb-12">
      <header className="bg-white border-b sticky top-0 z-10 px-6 py-4 flex items-center justify-between shadow-sm">
        <div>
          <h1 className="font-bold text-lg">Panel Moderasi</h1>
          <p className="text-xs text-gray-500">Virtual Photobooth</p>
        </div>
        <button
          onClick={handleLogout}
          disabled={loading}
          className="text-sm px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-full font-medium transition"
        >
          Keluar
        </button>
      </header>

      <div className="max-w-5xl mx-auto px-6 mt-8 space-y-8">
        {/* Info Acara */}
        <div className="bg-white rounded-xl shadow-sm border p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-1">Acara Aktif</h2>
            {selectedEvent ? (
              <>
                <p className="text-xl font-bold">{selectedEvent.title}</p>
                <div className="mt-2 flex gap-3 text-sm">
                  <a
                    href={`/${selectedEvent.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 hover:underline inline-flex items-center gap-1"
                  >
                    Buka Halaman Tamu ↗
                  </a>
                  <button
                    onClick={() => {
                      const url = `${window.location.origin}/${selectedEvent.slug}`;
                      navigator.clipboard.writeText(url);
                      alert("Link disalin!");
                    }}
                    className="text-gray-600 hover:text-black"
                  >
                    Salin Link
                  </button>
                </div>
              </>
            ) : (
              <p className="text-gray-400">Tidak ada acara yang dipilih.</p>
            )}
          </div>
          {events.length > 1 && (
            <div>
              <select
                className="border p-2 rounded bg-gray-50"
                value={selectedEvent?.slug || ""}
                onChange={(e) => loadData(e.target.value)}
              >
                {events.map((ev) => (
                  <option key={ev.slug} value={ev.slug}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Filter & Statistik */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex bg-gray-200 rounded-lg p-1 text-sm font-medium w-max">
            {(["all", "approved", "hidden"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-md capitalize ${
                  filter === f ? "bg-white shadow text-black" : "text-gray-600 hover:text-black"
                }`}
              >
                {f === "all" ? "Semua" : f === "approved" ? "Ditampilkan" : "Disembunyikan"}
              </button>
            ))}
          </div>
          <div className="text-sm text-gray-500 flex gap-4">
            <span>Total: <b>{memories.length}</b></span>
            <span>Tampil: <b className="text-green-600">{memories.filter(m => m.isApproved).length}</b></span>
            <span>Sembunyi: <b className="text-amber-600">{memories.filter(m => !m.isApproved).length}</b></span>
          </div>
        </div>

        {/* Grid Kenangan */}
        {filteredMemories.length === 0 ? (
          <div className="text-center py-20 bg-white border rounded-xl shadow-sm text-gray-500">
            Tidak ada kenangan yang ditemukan.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredMemories.map((m) => (
              <div key={m.id} className={`bg-white border rounded-xl overflow-hidden shadow-sm flex flex-col transition-all ${!m.isApproved ? "opacity-75 grayscale-[20%]" : ""}`}>
                <div className="relative aspect-[3/4] bg-gray-100">
                  <a href={`/api/photo/${m.photoDriveId}?e=${encodeURIComponent(m.eventSlug)}`} target="_blank" rel="noreferrer">
                    <SafeImage
                      src={`/api/photo/${m.photoDriveId}?w=400&e=${encodeURIComponent(m.eventSlug)}`}
                      alt={m.guestName}
                      className="w-full h-full object-cover object-top hover:opacity-90 transition"
                      loading="lazy"
                    />
                  </a>
                  {!m.isApproved && (
                    <div className="absolute top-2 right-2 bg-amber-500 text-white text-xs font-bold px-2 py-1 rounded shadow">
                      HIDDEN
                    </div>
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <h3 className="font-semibold truncate" title={m.guestName}>{m.guestName}</h3>
                  <p className="text-xs text-gray-400 mb-3">
                    {new Date(m.createdAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                  
                  {m.audioDriveId && (
                    <AudioPreview src={`/api/audio/${m.audioDriveId}?e=${encodeURIComponent(m.eventSlug)}`} className="mb-4" />
                  )}
                  
                  <div className="mt-auto grid grid-cols-2 gap-2 pt-2 border-t">
                    {m.isApproved ? (
                      <button
                        onClick={() => handleModerate(m.id, "hide")}
                        className="text-xs font-medium bg-amber-50 text-amber-700 hover:bg-amber-100 py-2 rounded"
                      >
                        Sembunyikan
                      </button>
                    ) : (
                      <button
                        onClick={() => handleModerate(m.id, "unhide")}
                        className="text-xs font-medium bg-green-50 text-green-700 hover:bg-green-100 py-2 rounded"
                      >
                        Tampilkan
                      </button>
                    )}
                    <button
                      onClick={() => handleModerate(m.id, "delete")}
                      className="text-xs font-medium bg-red-50 text-red-700 hover:bg-red-100 py-2 rounded"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
