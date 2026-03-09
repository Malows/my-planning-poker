import { describe, it, expect, beforeEach, vi } from "vitest";
import { mount } from "@vue/test-utils";
import Toast from "../components/common/Toast.vue";

describe("Toast", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders message", () => {
    const wrapper = mount(Toast, {
      props: {
        message: "Test message",
      },
    });

    expect(wrapper.text()).toBe("Test message");
  });

  it("emits dismiss on click", async () => {
    const wrapper = mount(Toast, {
      props: {
        message: "Test message",
      },
    });

    await wrapper.find(".toast").trigger("click");

    expect(wrapper.emitted("dismiss")).toBeTruthy();
  });

  it("auto-dismisses after duration", async () => {
    const wrapper = mount(Toast, {
      props: {
        message: "Test message",
        duration: 2000,
      },
    });

    expect(wrapper.find(".toast").exists()).toBe(true);

    vi.advanceTimersByTime(2000);

    await wrapper.vm.$nextTick();

    expect(wrapper.emitted("dismiss")).toBeTruthy();
  });

  it("does not auto-dismiss without duration", () => {
    const wrapper = mount(Toast, {
      props: {
        message: "Test message",
      },
    });

    vi.advanceTimersByTime(5000);

    expect(wrapper.emitted("dismiss")).toBeFalsy();
  });

  it("resets visibility when message changes", async () => {
    const wrapper = mount(Toast, {
      props: {
        message: "First message",
        duration: 1000,
      },
    });

    vi.advanceTimersByTime(500);
    await wrapper.setProps({ message: "Second message" });
    vi.advanceTimersByTime(500); // Advance to 1000ms total, triggering first message dismiss

    expect(wrapper.emitted("dismiss")).toHaveLength(1); // from first message
    // Should restart timer
  });
});
