import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string) => {
    throw new Error(`REDIRECT:${path}`);
  }),
}));

import { getSession, requireAuth } from "@/modules/auth";
import { createClient } from "@/lib/supabase/server";

const mockCreateClient = vi.mocked(createClient);

beforeEach(() => {
  vi.clearAllMocks();
});

describe("getSession", () => {
  it("returns null when Supabase returns no user", async () => {
    mockCreateClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
      },
    } as any);

    const result = await getSession();
    expect(result).toBeNull();
  });

  it("returns null when Supabase returns an error", async () => {
    mockCreateClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: null },
          error: new Error("auth error"),
        }),
      },
    } as any);

    const result = await getSession();
    expect(result).toBeNull();
  });

  it("returns user object when authenticated", async () => {
    const fakeUser = { id: "user-123", email: "test@example.com" };
    mockCreateClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: fakeUser }, error: null }),
      },
    } as any);

    const result = await getSession();
    expect(result).toEqual(fakeUser);
  });
});

describe("requireAuth", () => {
  it("redirects to /login when no user", async () => {
    mockCreateClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
      },
    } as any);

    await expect(requireAuth()).rejects.toThrow("REDIRECT:/login");
  });

  it("returns user when authenticated", async () => {
    const fakeUser = { id: "user-123", email: "test@example.com" };
    mockCreateClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: fakeUser }, error: null }),
      },
    } as any);

    const result = await requireAuth();
    expect(result).toEqual(fakeUser);
  });
});
