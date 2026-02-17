import { Kelviq } from "@kelviq/node-sdk";

export const kelviq = new Kelviq({
  accessToken: process.env.KELVIQ_API_KEY!,
  baseUrl: process.env.KELVIQ_API_BASE_URL || "https://stagingapi.kelviq.com",
  edgeApiUrl: "https://edge.stagingapi.kelviq.com",
});
