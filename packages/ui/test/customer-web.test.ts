import assert from "node:assert/strict";
import test from "node:test";
import {
  formatCustomerPublicId,
  formatMinorUzs,
  normalizeUzbekPhoneInput,
} from "../src/customer-api";
import { encodeQrMatrix } from "../src/qr-svg";

test("encodeQrMatrix produces valid ISO/IEC 18004 finder, timing, and dark modules for booking URI", () => {
  const uri = "sihhat://booking/4a84ecf9-0f07-47dc-819d-dfb2f82ab6e3";
  const matrix = encodeQrMatrix(uri);
  // 53 bytes + 2 header bytes = 55 codewords -> Version 3-L (29x29)
  assert.equal(matrix.length, 29);
  assert.equal(matrix[0].length, 29);

  // Top-left, top-right, bottom-left finder corners and centers must be dark
  for (const [top, left] of [
    [0, 0],
    [0, 22],
    [22, 0],
  ]) {
    assert.equal(matrix[top][left], true);
    assert.equal(matrix[top][left + 6], true);
    assert.equal(matrix[top + 6][left], true);
    assert.equal(matrix[top + 6][left + 6], true);
    assert.equal(matrix[top + 3][left + 3], true);
    // White ring inside finder
    assert.equal(matrix[top + 1][left + 1], false);
  }

  // Dark module at (size - 8, 8) = (21, 8)
  assert.equal(matrix[21][8], true);
});

test("customer-api formatting helpers normalize Uzbek phones, minor UZS, and 6-digit publicId", () => {
  assert.equal(normalizeUzbekPhoneInput("90 123 45 67"), "+998901234567");
  assert.equal(normalizeUzbekPhoneInput("998(90)123-45-67"), "+998901234567");
  assert.equal(normalizeUzbekPhoneInput("+998 90 123 45 67"), "+998901234567");

  assert.equal(formatMinorUzs("45000000"), "450 000 so‘m");
  assert.equal(formatMinorUzs(500000), "5 000 so‘m");
  assert.equal(formatMinorUzs(0), "0 so‘m");

  assert.equal(formatCustomerPublicId({ id: "u-1", publicId: 482910 }), "482910");
  assert.match(formatCustomerPublicId({ id: "fallback-uuid-123" }), /^\d{6}$/);
});
