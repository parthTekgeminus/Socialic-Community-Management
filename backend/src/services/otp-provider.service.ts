import { CONFIG } from "../config/config";

export interface OtpDispatchInput {
  phoneE164: string;
  otp: string;
  communityName: string;
  ttlSeconds: number;
}

export interface OtpDispatchResult {
  provider: "dev" | "msg91_whatsapp";
  providerRequestedId?: string;
}

export interface OtpSender {
  sendOtp(input: OtpDispatchInput): Promise<OtpDispatchResult>;
}

/** MSG91 WhatsApp endpoints require country-code digits without leading `+` (e.g. `919800000001`). */
export function toMsg91Digits(phone: string): string {
  return phone.replace(/\D/g, "");
}

export function buildMsg91WhatsAppPayload(params: {
  integratedNumber: string;
  templateName: string;
  languageCode: string;
  recipientPhoneE164: string;
  otp: string;
}) {
  return {
    integrated_number: toMsg91Digits(params.integratedNumber),
    content_type: "template" as const,
    payload: {
      type: "template" as const,
      template: {
        name: params.templateName,
        language: {
          code: params.languageCode,
          policy: "deterministic" as const,
        },
        to_and_components: [
          {
            to: [toMsg91Digits(params.recipientPhoneE164)],
            components: {
              body_1: {
                type: "text" as const,
                value: params.otp,
              },
            },
          },
        ],
      },
    },
  };
}

class DevConsoleOtpProvider implements OtpSender {
  async sendOtp(input: OtpDispatchInput): Promise<OtpDispatchResult> {
    console.log(
      [
        "",
        "==================================================",
        `[AUTH:DEV_OTP] Community : ${input.communityName}`,
        `[AUTH:DEV_OTP] Phone     : ${input.phoneE164}`,
        `[AUTH:DEV_OTP] OTP Code  : ${input.otp} (valid ${input.ttlSeconds}s)`,
        "==================================================",
        "",
      ].join("\n"),
    );
    return { provider: "dev" };
  }
}

class Msg91WhatsAppOtpProvider implements OtpSender {
  private readonly url =
    "https://control.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/bulk";

  async sendOtp(input: OtpDispatchInput): Promise<OtpDispatchResult> {
    const body = buildMsg91WhatsAppPayload({
      integratedNumber: CONFIG.MSG91_WHATSAPP_INTEGRATED_NUMBER,
      templateName: CONFIG.MSG91_WHATSAPP_TEMPLATE_NAME,
      languageCode: CONFIG.MSG91_WHATSAPP_TEMPLATE_LANG,
      recipientPhoneE164: input.phoneE164,
      otp: input.otp,
    });

    const response = await fetch(this.url, {
      method: "POST",
      headers: {
        authkey: CONFIG.MSG91_AUTH_KEY,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });

    const rawBody = await response.text().catch(() => "");
    let data: {
      status?: string;
      hasError?: boolean;
      message?: string;
      errors?: unknown;
      request_id?: string;
    } = {};

    if (rawBody) {
      try {
        data = JSON.parse(rawBody) as typeof data;
      } catch {
        // Keep rawBody fallback when MSG91 returns non-JSON text.
      }
    }

    if (
      !response.ok ||
      data.hasError ||
      data.status === "error" ||
      data.status === "fail"
    ) {
      const detail =
        (typeof data.errors === "string" && data.errors) ||
        (data.errors ? JSON.stringify(data.errors) : "") ||
        data.message ||
        rawBody.slice(0, 300) ||
        `HTTP ${response.status}`;

      console.error(
        `[OTP:MSG91] status=${response.status} body=${rawBody.slice(0, 500)}`,
      );
      throw new Error(`MSG91 WhatsApp OTP dispatch failed: ${detail}`);
    }

    return {
      provider: "msg91_whatsapp",
      providerRequestedId: data.request_id,
    };
  }
}

export function getOtpProvider(): OtpSender {
  if (CONFIG.OTP_PROVIDER === "msg91_whatsapp") {
    return new Msg91WhatsAppOtpProvider();
  }
  return new DevConsoleOtpProvider();
}

export interface ConsentNoticeInput {
  phoneE164: string;
  businessName: string;
  communityName: string;
  businessId: string;
}

export interface ConsentNoticeResult {
  sent: boolean;
  provider: "dev" | "msg91_whatsapp";
}

/**
 * Dispatches a DPDP consent/claim notice when a community lists a business
 * on behalf of a member. Logs clearly in dev mode; waits for an approved
 * MSG91 consent template before sending live WhatsApp notices.
 */
export async function sendListingConsentNotice(
  input: ConsentNoticeInput,
): Promise<ConsentNoticeResult> {
  if (CONFIG.OTP_PROVIDER === "dev") {
    console.log(
      [
        "",
        "==================================================",
        `[AUTH:CONSENT_NOTICE] Community : ${input.communityName}`,
        `[AUTH:CONSENT_NOTICE] Business  : ${input.businessName} (${input.businessId})`,
        `[AUTH:CONSENT_NOTICE] Recipient : ${input.phoneE164}`,
        "[AUTH:CONSENT_NOTICE] Action    : Verify OTP to claim or opt out.",
        "==================================================",
        "",
      ].join("\n"),
    );
    return { sent: true, provider: "dev" };
  }

  console.warn(
    `[OTP:CONSENT_NOTICE] Skipped live notice for ${input.businessId}: MSG91 consent template not configured yet.`,
  );
  return { sent: false, provider: "msg91_whatsapp" };
}
