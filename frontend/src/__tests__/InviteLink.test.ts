import { describe, it, expect, beforeEach, vi } from "vitest";
import { mount } from "@vue/test-utils";
import InviteLink from "../components/game/InviteLink.vue";

// Mock window.location
Object.defineProperty(window, "location", {
  value: {
    origin: "http://localhost:3000",
  },
  writable: true,
});

// Mock navigator.clipboard
Object.defineProperty(window.navigator, "clipboard", {
  value: {
    writeText: vi.fn(),
  },
  writable: true,
});

// Mock document
Object.defineProperty(document, "execCommand", { value: vi.fn(), writable: true });
vi.spyOn(document, "createElement");
vi.spyOn(document, "execCommand");
vi.spyOn(document.body, "appendChild").mockImplementation(() => {});
vi.spyOn(document.body, "removeChild").mockImplementation(() => {});

describe("InviteLink", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders invite code", () => {
    const wrapper = mount(InviteLink, {
      props: {
        inviteCode: "abc123",
      },
    });

    expect(wrapper.find(".invite-link__code").text()).toBe("abc123");
  });

  it("shows copy link button", () => {
    const wrapper = mount(InviteLink, {
      props: {
        inviteCode: "abc123",
      },
    });

    expect(wrapper.find("button").text()).toBe("📋 Copy Link");
  });

  it("copies link using clipboard API", async () => {
    const wrapper = mount(InviteLink, {
      props: {
        inviteCode: "abc123",
      },
    });

    await wrapper.find("button").trigger("click");

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith("http://localhost:3000/game/abc123");
    expect(wrapper.find("button").text()).toBe("✓ Copied!");
  });

  it("falls back to execCommand when clipboard fails", async () => {
    vi.mocked(navigator.clipboard.writeText).mockRejectedValue(new Error("Not supported"));

    const wrapper = mount(InviteLink, {
      props: {
        inviteCode: "abc123",
      },
    });

    await wrapper.find("button").trigger("click");

    expect(document.createElement).toHaveBeenCalledWith("input");
    expect(document.execCommand).toHaveBeenCalledWith("copy");
    expect(wrapper.find("button").text()).toBe("✓ Copied!");
  });

  it("resets copied state after timeout", async () => {
    vi.useFakeTimers();

    const wrapper = mount(InviteLink, {
      props: {
        inviteCode: "abc123",
      },
    });

    await wrapper.find("button").trigger("click");
    expect(wrapper.find("button").text()).toBe("✓ Copied!");

    vi.advanceTimersByTime(2000);

    await wrapper.vm.$nextTick();
    expect(wrapper.find("button").text()).toBe("📋 Copy Link");

    vi.restoreAllMocks();
  });
});
