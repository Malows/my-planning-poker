import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import ConnectionBanner from "../components/common/ConnectionBanner.vue";

describe("ConnectionBanner", () => {
  it("does not render for connected status", () => {
    const wrapper = mount(ConnectionBanner, {
      props: {
        status: "connected",
        error: null,
      },
    });

    expect(wrapper.find(".connection-banner").exists()).toBe(false);
  });

  it("renders reconnecting banner with spinner", () => {
    const wrapper = mount(ConnectionBanner, {
      props: {
        status: "reconnecting",
        error: null,
      },
    });

    const banner = wrapper.find(".connection-banner");
    expect(banner.exists()).toBe(true);
    expect(banner.text()).toContain("Reconnecting…");
    expect(wrapper.find(".connection-banner__spinner").exists()).toBe(true);
  });

  it("renders disconnected banner with error", () => {
    const wrapper = mount(ConnectionBanner, {
      props: {
        status: "disconnected",
        error: "Connection failed",
      },
    });

    expect(wrapper.find(".connection-banner").text()).toBe("Connection failed");
  });

  it("renders disconnected banner without error", () => {
    const wrapper = mount(ConnectionBanner, {
      props: {
        status: "disconnected",
        error: null,
      },
    });

    expect(wrapper.find(".connection-banner").text()).toBe("Disconnected from server");
  });

  it("renders for connecting status", () => {
    const wrapper = mount(ConnectionBanner, {
      props: {
        status: "connecting",
        error: null,
      },
    });

    expect(wrapper.find(".connection-banner").exists()).toBe(false); // only reconnecting and disconnected
  });
});
