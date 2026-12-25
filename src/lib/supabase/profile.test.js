import { describe, it, expect, vi, beforeEach } from "vitest";
import { buildProfilePayload, ensureProfileForUser } from "./profile";

describe("buildProfilePayload", () => {
  it("extracts full_name, email, and avatar_url from user metadata", () => {
    const payload = buildProfilePayload({
      id: "user-123",
      email: "ada@example.com",
      user_metadata: {
        full_name: "Ada Lovelace",
        avatar_url: "https://example.com/ada.png",
      },
    });

    expect(payload).toEqual({
      user_id: "user-123",
      email: "ada@example.com",
      full_name: "Ada Lovelace",
      avatar_url: "https://example.com/ada.png",
    });
  });

  it("handles missing user_metadata and falls back to first/last name or null", () => {
    expect(
      buildProfilePayload({
        id: "user-456",
        email: "new@example.com",
      })
    ).toEqual({
      user_id: "user-456",
      email: "new@example.com",
      full_name: null,
      avatar_url: "",
    });

    expect(
      buildProfilePayload({
        id: "user-789",
        email: "grace@example.com",
        user_metadata: { first_name: "Grace", last_name: "Hopper" },
      })
    ).toEqual({
      user_id: "user-789",
      email: "grace@example.com",
      full_name: "Grace Hopper",
      avatar_url: "",
    });
  });
});

describe("ensureProfileForUser", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("returns existing profile without inserting", async () => {
    const existing = { id: "prof-1", user_id: "user-1", email: "a@b.com" };
    const insert = vi.fn();
    const supabase = {
      from: vi.fn(() => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: existing, error: null }),
          }),
        }),
        insert,
      })),
    };

    const result = await ensureProfileForUser(supabase, {
      id: "user-1",
      email: "a@b.com",
    });

    expect(result).toEqual(existing);
    expect(insert).not.toHaveBeenCalled();
  });

  it("inserts a new profile when none exists", async () => {
    const created = {
      id: "prof-2",
      user_id: "user-2",
      email: "new@b.com",
      full_name: null,
      avatar_url: "",
    };

    const supabase = {
      from: vi.fn(() => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: null, error: null }),
          }),
        }),
        insert: () => ({
          select: () => ({
            single: async () => ({ data: created, error: null }),
          }),
        }),
      })),
    };

    const result = await ensureProfileForUser(supabase, {
      id: "user-2",
      email: "new@b.com",
    });

    expect(result).toEqual(created);
  });

  it("falls back to /api/sync-profile when client insert is blocked", async () => {
    const synced = { id: "prof-3", user_id: "user-3", email: "rls@b.com" };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, profile: synced }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const supabase = {
      from: vi.fn(() => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: null, error: null }),
          }),
        }),
        insert: () => ({
          select: () => ({
            single: async () => ({
              data: null,
              error: { message: "new row violates row-level security policy" },
            }),
          }),
        }),
      })),
    };

    const result = await ensureProfileForUser(supabase, {
      id: "user-3",
      email: "rls@b.com",
    });

    expect(fetchMock).toHaveBeenCalledWith("/api/sync-profile", {
      method: "POST",
    });
    expect(result).toEqual(synced);
  });
});
