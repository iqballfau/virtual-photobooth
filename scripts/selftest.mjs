/**
 * scripts/selftest.mjs
 * Script pengujian mandiri lokal untuk memverifikasi endpoint API kritis.
 * Jalankan terhadap server lokal yang sedang aktif (PORT default: 3000 atau kirim via argumen).
 */

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3006/photobooth";

async function runTests() {
  console.log(`[SelfTest] Memulai pengujian terhadap: ${BASE_URL}\n`);
  let passed = 0;
  let total = 5;

  // Test 1: (a) /api/photo/<id-acak> -> 404
  try {
    const randomId = "invalid_random_file_id_9999999999";
    const res = await fetch(`${BASE_URL}/api/photo/${randomId}`);
    if (res.status === 404) {
      console.log("✓ TEST 1 PASSED: /api/photo/<id-acak> menghasilkan status 404 Not Found.");
      passed++;
    } else {
      console.error(`✗ TEST 1 FAILED: /api/photo/<id-acak> menghasilkan status ${res.status} (diharapkan 404).`);
    }
  } catch (err) {
    console.error("✗ TEST 1 ERROR:", err.message);
  }

  // Test 2: (b) /api/audio dengan Range: bytes=0-99 pada file valid -> 206 dengan Content-Range
  try {
    const validAudioId = "1UE4PVCFmnagngeCLJiJjgl47JZQELbo7";
    const res = await fetch(`${BASE_URL}/api/audio/${validAudioId}`, {
      headers: { Range: "bytes=0-99" },
    });
    const contentRange = res.headers.get("content-range");
    if (res.status === 206 && contentRange && contentRange.startsWith("bytes 0-99/")) {
      console.log(`✓ TEST 2 PASSED: /api/audio dengan Range menghasilkan status 206 dan Content-Range: "${contentRange}".`);
      passed++;
    } else {
      console.error(`✗ TEST 2 FAILED: status=${res.status} (diharapkan 206), Content-Range="${contentRange}".`);
    }
  } catch (err) {
    console.error("✗ TEST 2 ERROR:", err.message);
  }

  // Test 3: (c) Login PIN salah 6 kali -> 429
  try {
    const testIp = `test-runner-${Date.now()}`;
    let hit429 = false;
    for (let i = 1; i <= 6; i++) {
      const res = await fetch(`${BASE_URL}/api/admin/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "cf-connecting-ip": testIp,
        },
        body: JSON.stringify({ pin: "wrong_pin_123" }),
      });

      if (i <= 5) {
        if (res.status !== 401) {
          console.warn(`  [Percobaan ${i}] status=${res.status}`);
        }
      } else {
        if (res.status === 429) {
          hit429 = true;
          const retryAfter = res.headers.get("retry-after");
          console.log(`✓ TEST 3 PASSED: Login PIN salah ke-6 kali terkunci dengan status 429 (Retry-After: ${retryAfter} detik).`);
          passed++;
        } else {
          console.error(`✗ TEST 3 FAILED: Percobaan ke-6 menghasilkan status ${res.status} (diharapkan 429).`);
        }
      }
    }
  } catch (err) {
    console.error("✗ TEST 3 ERROR:", err.message);
  }


  // Test 4: body multipart rusak -> 400 (bukan 500)
  try {
    const res = await fetch(`${BASE_URL}/api/upload`, {
      method: "POST",
      headers: {
        "Content-Type": "multipart/form-data; boundary=----selftest",
        "x-device-id": `selftest-${Date.now()}-a`,
        "cf-connecting-ip": `selftest-ip-${Date.now()}-a`,
      },
      body: "garbage-not-multipart",
    });
    if (res.status === 400) {
      console.log("✓ TEST 4 PASSED: body multipart rusak menghasilkan 400.");
      passed++;
    } else {
      console.error(`✗ TEST 4 FAILED: status=${res.status} (diharapkan 400).`);
    }
  } catch (err) {
    console.error("✗ TEST 4 ERROR:", err.message);
  }

  // Test 5: audio MIME ilegal -> 400, ditolak SEBELUM upload ke Drive
  // (slug/event dibaca dari TEST_EVENT_SLUG, default acara utama "iqbal-aprilivia"; validasi audio
  //  terjadi sebelum cek event, jadi request ini ditolak 400 tanpa menyentuh Drive.)
  try {
    const slug = process.env.TEST_EVENT_SLUG || "aprilivia-iqbal";
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
    const form = new FormData();
    form.append("eventSlug", slug);
    form.append("guestName", "Selftest");
    form.append("frameId", process.env.TEST_FRAME_ID || "frame-single-1080x1350");
    form.append("photo", new Blob([jpeg], { type: "image/jpeg" }), "photo.jpg");
    form.append("audio", new Blob(["<html></html>"], { type: "text/html" }), "audio.html");
    form.append("audioDurationMs", "1000");
    const res = await fetch(`${BASE_URL}/api/upload`, {
      method: "POST",
      headers: {
        "x-device-id": `selftest-${Date.now()}-b`,
        "cf-connecting-ip": `selftest-ip-${Date.now()}-b`,
      },
      body: form,
    });
    const body = await res.json().catch(() => ({}));
    if (res.status === 400) {
      console.log(`✓ TEST 5 PASSED: audio MIME ilegal menghasilkan 400 ("${body.error}").`);
      passed++;
    } else {
      console.error(`✗ TEST 5 FAILED: status=${res.status} (diharapkan 400). Pastikan TEST_FRAME_ID adalah id bingkai yang valid.`);
    }
  } catch (err) {
    console.error("✗ TEST 5 ERROR:", err.message);
  }

  console.log(`\n[SelfTest Selesai] ${passed}/${total} pengujian berhasil.`);
  if (passed !== total) process.exit(1);
}

runTests();
