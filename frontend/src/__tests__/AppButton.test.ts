import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import AppButton from "../components/common/AppButton.vue";

describe("AppButton", () => {
  it("renders with default classes", () => {
    const wrapper = mount(AppButton, {
      slots: {
        default: "Click me",
      },
    });

    const button = wrapper.find("button");
    expect(button.text()).toBe("Click me");
    expect(button.classes()).toContain("app-btn");
    expect(button.classes()).toContain("app-btn--primary");
    expect(button.classes()).toContain("app-btn--md");
  });

  it("applies variant classes", () => {
    const wrapper = mount(AppButton, {
      props: {
        variant: "secondary",
      },
      slots: {
        default: "Button",
      },
    });

    expect(wrapper.find("button").classes()).toContain("app-btn--secondary");
  });

  it("applies size classes", () => {
    const wrapper = mount(AppButton, {
      props: {
        size: "lg",
      },
      slots: {
        default: "Button",
      },
    });

    expect(wrapper.find("button").classes()).toContain("app-btn--lg");
  });

  it("applies block class", () => {
    const wrapper = mount(AppButton, {
      props: {
        block: true,
      },
      slots: {
        default: "Button",
      },
    });

    expect(wrapper.find("button").classes()).toContain("app-btn--block");
  });

  it("is disabled when disabled prop is true", () => {
    const wrapper = mount(AppButton, {
      props: {
        disabled: true,
      },
      slots: {
        default: "Button",
      },
    });

    const button = wrapper.find("button");
    expect(button.attributes("disabled")).toBeDefined();
  });

  it("is disabled when loading prop is true", () => {
    const wrapper = mount(AppButton, {
      props: {
        loading: true,
      },
      slots: {
        default: "Button",
      },
    });

    const button = wrapper.find("button");
    expect(button.attributes("disabled")).toBeDefined();
    expect(button.classes()).toContain("app-btn--loading");
  });

  it("emits click event", async () => {
    const wrapper = mount(AppButton, {
      slots: {
        default: "Button",
      },
    });

    await wrapper.find("button").trigger("click");

    expect(wrapper.emitted("click")).toBeTruthy();
  });
});
