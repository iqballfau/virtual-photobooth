"use client";

import { useEffect, useState, FormEvent } from "react";
import type { EventRecord, MemoryRecord } from "@/types/booth";
import { AudioPreview } from "@/components/AudioPreview";
import { SafeImage } from "@/components/SafeImage";
import { EventQRCode } from "@/components/admin/EventQRCode";
import { withBasePath } from "@/lib/basePath";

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
      const res = await fetch(withBasePath("/api/admin/session"));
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
      const url = withBasePath(slug ? `/api/admin/moderate?slug=${encodeURIComponent(slug)}` : "/api/admin/moderate");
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
      const res = await fetch(withBasePath("/api/admin/login"), {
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
      await fetch(withBasePath("/api/admin/logout"), { method: "POST" });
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
      const res = await fetch(withBasePath("/api/admin/moderate"), {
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
      <main className="min-h-screen bg-wedding-ivory text-wedding-brown flex flex-col items-center justify-center p-4">
        <div className="bg-wedding-ivory border border-wedding-taupe p-8 rounded-2xl shadow-lg max-w-sm w-full">
          <h1 className="text-xl font-bold text-center mb-2">Panel Admin</h1>
          <p className="text-sm text-wedding-brown/90 text-center mb-6">Virtual Photobooth</p>
          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <div>
              <label className="block text-sm font-medium text-wedding-brown mb-1">PIN Admin</label>
              <input
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="w-full border border-wedding-mocha bg-wedding-ivory rounded-lg p-3 text-center tracking-[0.5em] placeholder:text-wedding-brown/90 focus:border-wedding-eucalyptus focus:ring-2 focus:ring-wedding-sage outline-none"
                placeholder="••••••••"
                maxLength={32}
                required
                autoFocus
              />
            </div>
            {loginError && <p className="text-sm font-medium text-wedding-brown bg-wedding-blush/60 rounded-lg px-3 py-2 text-center">{loginError}</p>}
            <button
              type="submit"
              disabled={loading || !pin}
              className="w-full bg-wedding-olive text-wedding-on-dark py-3 rounded-lg font-semibold hover:bg-wedding-olive-hover disabled:bg-wedding-taupe disabled:text-wedding-brown"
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
    <main className="min-h-screen bg-wedding-ivory text-wedding-brown pb-12">
      <header className="bg-wedding-ivory border-b border-wedding-taupe sticky top-0 z-10 px-6 py-4 flex items-center justify-between shadow-sm">
        <div>
          <h1 className="font-bold text-lg">Panel Moderasi</h1>
          <p className="text-xs text-wedding-brown/90">Virtual Photobooth</p>
        </div>
        <button
          onClick={handleLogout}
          disabled={loading}
          className="text-sm px-4 py-2 bg-wedding-beige text-wedding-brown hover:bg-wedding-taupe/50 rounded-full font-medium transition"
        >
          Keluar
        </button>
      </header>

      <div className="max-w-5xl mx-auto px-6 mt-8 space-y-8">
        {/* Info Acara */}
        <div className="bg-wedding-ivory rounded-xl shadow-sm border border-wedding-taupe p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-wedding-brown/90 uppercase tracking-wider mb-1">Acara Aktif</h2>
            {selectedEvent ? (
              <>
                <p className="text-xl font-bold">{selectedEvent.title}</p>
                <div className="mt-4 pt-4 border-t border-wedding-taupe w-full">
                  <EventQRCode slug={selectedEvent.slug} title={selectedEvent.title} />
                </div>
              </>
            ) : (
              <p className="text-wedding-brown/90">Tidak ada acara yang dipilih.</p>
            )}
          </div>
          {events.length > 1 && (
            <div>
              <select
                className="border border-wedding-mocha p-2 rounded bg-wedding-ivory text-wedding-brown"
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
          <div className="flex bg-wedding-beige rounded-lg p-1 text-sm font-medium w-max">
            {(["all", "approved", "hidden"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-md capitalize ${
                  filter === f ? "bg-wedding-ivory shadow text-wedding-brown" : "text-wedding-brown/90 hover:text-wedding-brown"
                }`}
              >
                {f === "all" ? "Semua" : f === "approved" ? "Ditampilkan" : "Disembunyikan"}
              </button>
            ))}
          </div>
          <div className="text-sm text-wedding-brown/90 flex gap-4">
            <span>Total: <b>{memories.length}</b></span>
            <span>Tampil: <b className="text-wedding-olive">{memories.filter(m => m.isApproved).length}</b></span>
            <span>Sembunyi: <b className="text-wedding-brown">{memories.filter(m => !m.isApproved).length}</b></span>
          </div>
        </div>

        {/* Grid Kenangan */}
        {filteredMemories.length === 0 ? (
          <div className="text-center py-20 bg-wedding-ivory border border-wedding-taupe rounded-xl shadow-sm text-wedding-brown/90">
            Tidak ada kenangan yang ditemukan.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredMemories.map((m) => (
              <div key={m.id} className={`bg-wedding-ivory border border-wedding-taupe rounded-xl overflow-hidden shadow-sm flex flex-col transition-all ${!m.isApproved ? "opacity-75 grayscale-[20%]" : ""}`}>
                <div className="relative aspect-[3/4] bg-wedding-beige">
                  <a href={withBasePath(`/api/photo/${m.photoDriveId}?e=${encodeURIComponent(m.eventSlug)}`)} target="_blank" rel="noreferrer">
                    <SafeImage
                      src={withBasePath(`/api/photo/${m.photoDriveId}?w=400&e=${encodeURIComponent(m.eventSlug)}`)}
                      alt={m.guestName}
                      className="w-full h-full object-cover object-top hover:opacity-90 transition"
                      loading="lazy"
                    />
                  </a>
                  {!m.isApproved && (
                    <div className="absolute top-2 right-2 bg-wedding-brown text-wedding-on-dark text-xs font-bold px-2 py-1 rounded shadow">
                      HIDDEN
                    </div>
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <h3 className="font-semibold truncate" title={m.guestName}>{m.guestName}</h3>
                  <p className="text-xs text-wedding-brown/90 mb-3">
                    {new Date(m.createdAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                  
                  {m.audioDriveId && (
                    <AudioPreview src={withBasePath(`/api/audio/${m.audioDriveId}?e=${encodeURIComponent(m.eventSlug)}`)} className="mb-4" />
                  )}
                  
                  <div className="mt-auto grid grid-cols-2 gap-2 pt-2 border-t border-wedding-taupe">
                    {m.isApproved ? (
                      <button
                        onClick={() => handleModerate(m.id, "hide")}
                        className="text-xs font-medium bg-wedding-beige text-wedding-brown hover:bg-wedding-taupe/50 py-2 rounded"
                      >
                        Sembunyikan
                      </button>
                    ) : (
                      <button
                        onClick={() => handleModerate(m.id, "unhide")}
                        className="text-xs font-medium bg-wedding-sage/20 text-wedding-olive-hover hover:bg-wedding-sage/40 py-2 rounded"
                      >
                        Tampilkan
                      </button>
                    )}
                    <button
                      onClick={() => handleModerate(m.id, "delete")}
                      className="text-xs font-medium bg-wedding-blush/60 text-wedding-brown hover:bg-wedding-blush py-2 rounded"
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
