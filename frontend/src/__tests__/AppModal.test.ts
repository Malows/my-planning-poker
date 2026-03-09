import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import AppModal from "../components/common/AppModal.vue";

describe("AppModal", () => {
  const mountOptions = {
    global: {
      stubs: {
        Teleport: { template: "<div><slot /></div>" },
      },
    },
  };

  it("does not render when show is false", () => {
    const wrapper = mount(AppModal, {
      props: {
        show: false,
      },
      slots: {
        default: "<p>Content</p>",
      },
      ...mountOptions,
    });

    expect(wrapper.find(".modal-overlay").exists()).toBe(false);
  });

  it("renders modal when show is true", () => {
    const wrapper = mount(AppModal, {
      props: {
        show: true,
      },
      slots: {
        default: "<p>Content</p>",
      },
      ...mountOptions,
    });

    expect(wrapper.find(".modal-overlay").exists()).toBe(true);
    expect(wrapper.find(".modal").exists()).toBe(true);
    expect(wrapper.find(".modal__body").text()).toBe("Content");
  });

  it("renders title when provided", () => {
    const wrapper = mount(AppModal, {
      props: {
        show: true,
        title: "Test Modal",
      },
      ...mountOptions,
    });

    expect(wrapper.find(".modal__title").text()).toBe("Test Modal");
    expect(wrapper.find(".modal__close").exists()).toBe(true);
  });

  it("does not render header without title", () => {
    const wrapper = mount(AppModal, {
      props: {
        show: true,
      },
      ...mountOptions,
    });

    expect(wrapper.find(".modal__header").exists()).toBe(false);
  });

  it("emits close on overlay click", async () => {
    const wrapper = mount(AppModal, {
      props: {
        show: true,
      },
      ...mountOptions,
    });

    await wrapper.find(".modal-overlay").trigger("click");

    expect(wrapper.emitted("close")).toBeTruthy();
  });

  it("emits close on close button click", async () => {
    const wrapper = mount(AppModal, {
      props: {
        show: true,
        title: "Test",
      },
      ...mountOptions,
    });

    await wrapper.find(".modal__close").trigger("click");

    expect(wrapper.emitted("close")).toBeTruthy();
  });

  it("does not emit close on modal content click", async () => {
    const wrapper = mount(AppModal, {
      props: {
        show: true,
      },
      slots: {
        default: "<button>Inside</button>",
      },
      ...mountOptions,
    });

    await wrapper.find(".modal__body button").trigger("click");

    expect(wrapper.emitted("close")).toBeFalsy();
  });
});
