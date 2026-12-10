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

    const data = (await response.json().catch(() => ({}))) as {
      status?: string;
      message?: string;
      request_id?: string;
    };

    if (!response.ok || data.status === "error") {
      throw new Error(
        data.message ||
          `MSG91 WhatsApp OTP dispatch failed with HTTP ${response.status}`,
      );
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
