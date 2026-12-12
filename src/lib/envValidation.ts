export function checkServerEnvironment(): { healthy: boolean; errors: string[] } {
  const errors: string[] = [];

  // Check Drive Credentials
  if (!process.env.GOOGLE_CLIENT_ID) errors.push("GOOGLE_CLIENT_ID missing");
  if (!process.env.GOOGLE_CLIENT_SECRET) errors.push("GOOGLE_CLIENT_SECRET missing");
  if (!process.env.GOOGLE_REFRESH_TOKEN) errors.push("GOOGLE_REFRESH_TOKEN missing");
  if (!process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID) errors.push("GOOGLE_DRIVE_ROOT_FOLDER_ID missing");
  if (!process.env.GOOGLE_EVENTS_DB_FILE_ID) errors.push("GOOGLE_EVENTS_DB_FILE_ID missing");

  // Check Admin PIN
  const pin = process.env.ADMIN_PIN?.trim();
  if (!pin) {
    errors.push("ADMIN_PIN missing");
  } else if (process.env.NODE_ENV === "production" && (pin === "123456" || pin.length < 6)) {
    errors.push("ADMIN_PIN uses weak default value in production");
  }

  // Check Admin Secret
  const secret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (!secret) {
    errors.push("ADMIN_SESSION_SECRET missing");
  } else if (secret.length < 32) {
    errors.push("ADMIN_SESSION_SECRET is too short (< 32 chars)");
  }

  if (errors.length > 0) {
    // Only log the keys, never the values
    console.error("[Env Validation] Server environment is misconfigured:", errors.join(", "));
    return { healthy: false, errors };
  }

  return { healthy: true, errors: [] };
}
