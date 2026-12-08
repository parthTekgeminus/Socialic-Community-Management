import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  AuthError,
  hashOtpCode,
  normalizePhoneE164,
  signAccessToken,
  verifyAccessToken,
  verifyOtpHash,
} from "./auth.service";
import {
  buildMsg91WhatsAppPayload,
  toMsg91Digits,
} from "./otp-provider.service";

describe("auth.service & otp-provider.service", () => {
  it("normalizes Indian local and formatted numbers to E.164", () => {
    assert.equal(normalizePhoneE164("9800000001"), "+919800000001");
    assert.equal(normalizePhoneE164("098000-00001"), "+919800000001");
    assert.equal(normalizePhoneE164("+91 98000 00001"), "+919800000001");
    assert.equal(normalizePhoneE164("+14155552671"), "+14155552671");
    assert.throws(() => normalizePhoneE164("12345"), AuthError);
  });

  it("verifies HMAC OTP hashes and rejects tampered codes", () => {
    const hash = hashOtpCode("otp_123", "482910");
    assert.equal(verifyOtpHash("otp_123", "482910", hash), true);
    assert.equal(verifyOtpHash("otp_123", "000000", hash), false);
    assert.equal(verifyOtpHash("otp_other", "482910", hash), false);
  });

  it("enforces tenant communityId when verifying signed access JWTs", () => {
    const token = signAccessToken({
      uid: "usr_jsgif_demo_01",
      communityId: "comm_jsgif_01",
      role: "member",
      sessionId: "ses_abc",
    });

    const claims = verifyAccessToken(token, "comm_jsgif_01");
    assert.equal(claims.sub, "usr_jsgif_demo_01");
    assert.equal(claims.communityId, "comm_jsgif_01");

    assert.throws(
      () => verifyAccessToken(token, "comm_other_02"),
      /does not belong to this community/,
    );
  });

  it("formats MSG91 WhatsApp payload without leading plus signs", () => {
    assert.equal(toMsg91Digits("+919800000001"), "919800000001");

    const payload = buildMsg91WhatsAppPayload({
      integratedNumber: "+919999999999",
      templateName: "socialic_login_otp",
      languageCode: "en",
      recipientPhoneE164: "+919800000001",
      otp: "654321",
    });

    assert.equal(payload.integrated_number, "919999999999");
    assert.equal(
      payload.payload.template.to_and_components[0]?.to[0],
      "919800000001",
    );
    assert.equal(
      payload.payload.template.to_and_components[0]?.components.body_1.value,
      "654321",
    );
  });
});