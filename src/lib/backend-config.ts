export function backendConfigurationError() {
  if (!process.env.MONGODB_URI) return "MongoDB is not configured. Add MONGODB_URI to .env.local.";
  if (!process.env.AUTH_SECRET || new TextEncoder().encode(process.env.AUTH_SECRET).length < 32) {
    return "Authentication is not configured. Set AUTH_SECRET to a random value of at least 32 bytes.";
  }
  return null;
}
