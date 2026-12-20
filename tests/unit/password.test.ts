import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/server/auth/password";

describe("password hashing (crypto.scrypt)", () => {
  it("gera salts únicos por chamada e valida a senha correta", async () => {
    const hash1 = await hashPassword("SenhaForte123!");
    const hash2 = await hashPassword("SenhaForte123!");

    expect(hash1).toMatch(/^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
    expect(hash1).not.toBe(hash2);

    await expect(verifyPassword("SenhaForte123!", hash1)).resolves.toBe(true);
    await expect(verifyPassword("SenhaForte123!", hash2)).resolves.toBe(true);
  });

  it("rejeita senhas incorretas e hashes malformados", async () => {
    const hash = await hashPassword("MinhaSenha2026");

    await expect(verifyPassword("OutraSenha2026", hash)).resolves.toBe(false);
    await expect(verifyPassword("MinhaSenha2026", "texto-puro")).resolves.toBe(false);
    await expect(verifyPassword("MinhaSenha2026", "bcrypt$abc$def")).resolves.toBe(false);
  });
});
