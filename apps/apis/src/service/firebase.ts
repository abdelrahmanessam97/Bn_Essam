import { cert, initializeApp } from "firebase-admin/app";
import { getMessaging, type Messaging } from "firebase-admin/messaging";
import { env } from "../config/env.js";

const MAX_TOKENS_PER_REQUEST = 500;

export interface PushInput {
  title: string;
  body: string;
  data: Record<string, string>;
}

// undefined until first use, null when push is unavailable
let messaging: Messaging | null | undefined;

function getMessagingClient(): Messaging | null {
  if (messaging !== undefined) {
    return messaging;
  }

  messaging = null;
  if (
    !env.FIREBASE_PROJECT_ID ||
    !env.FIREBASE_CLIENT_EMAIL ||
    !env.FIREBASE_PRIVATE_KEY
  ) {
    console.warn(
      "Push notifications are off. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY to turn them on.",
    );
    return messaging;
  }

  try {
    const app = initializeApp({
      credential: cert({
        projectId: env.FIREBASE_PROJECT_ID,
        clientEmail: env.FIREBASE_CLIENT_EMAIL,
        // hosting dashboards store the key's line breaks as \n
        privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
      }),
    });
    messaging = getMessaging(app);
  } catch (error) {
    console.error("Push notifications are off. Firebase setup failed:", error);
  }
  return messaging;
}

function isInvalidTokenError(
  error: { code: string; message: string } | undefined,
): boolean {
  const code = error?.code.replace(/^messaging\//, "");
  if (
    code === "registration-token-not-registered" ||
    code === "invalid-registration-token"
  ) {
    return true;
  }
  // malformed tokens share this code with invalid payloads
  return (
    code === "invalid-argument" &&
    /registration token/i.test(error?.message ?? "")
  );
}

// returns the tokens that Firebase no longer accepts
export async function sendPush(
  tokens: string[],
  input: PushInput,
): Promise<string[]> {
  if (tokens.length === 0) {
    return [];
  }
  const client = getMessagingClient();
  if (!client) {
    return [];
  }

  const invalidTokens: string[] = [];
  for (let start = 0; start < tokens.length; start += MAX_TOKENS_PER_REQUEST) {
    const batch = tokens.slice(start, start + MAX_TOKENS_PER_REQUEST);
    const result = await client.sendEachForMulticast({
      tokens: batch,
      data: {
        ...input.data,
        title: input.title,
        body: input.body,
      },
      webpush: {
        headers: { Urgency: "high" },
        fcmOptions: { link: input.data.href || "/inbox" },
      },
    });

    result.responses.forEach((response, index) => {
      if (response.success) {
        return;
      }
      const token = batch[index];
      if (token && isInvalidTokenError(response.error)) {
        invalidTokens.push(token);
      } else {
        console.error("Push delivery failed:", response.error);
      }
    });
  }
  return invalidTokens;
}
