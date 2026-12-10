import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  AuthError,
  generateNumericOtp,
  hashOtpCode,
  normalizePhoneE164,
  signAccessToken,
  verifyAccessToken,
  verifyOtpHash,
} from "./auth.service";
import { parseBackendEnv } from "../config/config";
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
  it("selects DEV_OTP in development and TEST_OTP in test only when OTP_PROVIDER=dev", () => {
    assert.equal(
      generateNumericOtp({
        NODE_ENV: "development",
        OTP_PROVIDER: "dev",
        DEV_OTP: "123456",
        TEST_OTP: "654321",
      }),
      "123456",
    );

    assert.equal(
      generateNumericOtp({
        NODE_ENV: "test",
        OTP_PROVIDER: "dev",
        DEV_OTP: "123456",
        TEST_OTP: "654321",
      }),
      "654321",
    );

    const prodOtp = generateNumericOtp({
      NODE_ENV: "production",
      OTP_PROVIDER: "dev",
      DEV_OTP: "012345",
      TEST_OTP: "065432",
    });
    assert.match(prodOtp, /^\d{6}$/);
    assert.notEqual(prodOtp, "012345");
    assert.notEqual(prodOtp, "065432");

    const msg91Otp = generateNumericOtp({
      NODE_ENV: "development",
      OTP_PROVIDER: "msg91_whatsapp",
      DEV_OTP: "012345",
      TEST_OTP: "065432",
    });
    assert.match(msg91Otp, /^\d{6}$/);
    assert.notEqual(msg91Otp, "012345");
  });

  it("rejects DEV_OTP and TEST_OTP at config parse in production or when using MSG91", () => {
    const validDev = parseBackendEnv({
      NODE_ENV: "development",
      OTP_PROVIDER: "dev",
      DEV_OTP: "123456",
    });
    assert.equal(validDev.DEV_OTP, "123456");

    const validTest = parseBackendEnv({
      NODE_ENV: "test",
      OTP_PROVIDER: "dev",
      TEST_OTP: "654321",
    });
    assert.equal(validTest.TEST_OTP, "654321");

    assert.throws(
      () =>
        parseBackendEnv({
          NODE_ENV: "production",
          OTP_PROVIDER: "dev",
          JWT_ACCESS_SECRET: "a".repeat(32),
          DEV_OTP: "123456",
        }),
      /DEV_OTP is forbidden when NODE_ENV=production/,
    );

    assert.throws(
      () =>
        parseBackendEnv({
          NODE_ENV: "test",
          OTP_PROVIDER: "msg91_whatsapp",
          MSG91_AUTH_KEY: "key",
          MSG91_WHATSAPP_INTEGRATED_NUMBER: "919999999999",
          MSG91_WHATSAPP_TEMPLATE_NAME: "otp_tpl",
          TEST_OTP: "123456",
        }),
      /TEST_OTP is only allowed when OTP_PROVIDER=dev/,
    );

    assert.throws(
      () =>
        parseBackendEnv({
          NODE_ENV: "development",
          OTP_PROVIDER: "dev",
          DEV_OTP: "123",
        }),
      /6-digit numeric OTP/,
    );
  });
});
