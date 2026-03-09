import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import TextInput from "../components/common/TextInput.vue";

describe("TextInput", () => {
  it("renders input with label", () => {
    const wrapper = mount(TextInput, {
      props: {
        label: "Name",
        placeholder: "Enter name",
        required: true,
      },
    });

    expect(wrapper.find("label").text()).toBe("Name");
    expect(wrapper.find("input").attributes("placeholder")).toBe("Enter name");
    expect(wrapper.find("input").attributes("required")).toBeDefined();
  });

  it("does not render label if not provided", () => {
    const wrapper = mount(TextInput, {
      props: {
        placeholder: "Enter text",
      },
    });

    expect(wrapper.find("label").exists()).toBe(false);
    expect(wrapper.find("input").attributes("placeholder")).toBe("Enter text");
  });

  it("supports v-model", async () => {
    const wrapper = mount(TextInput);

    const input = wrapper.find("input");
    await input.setValue("test value");

    expect(wrapper.emitted("update:modelValue")).toBeTruthy();
    expect(wrapper.emitted("update:modelValue")![0]).toEqual(["test value"]);
  });

  it("applies maxlength", () => {
    const wrapper = mount(TextInput, {
      props: {
        maxlength: 10,
      },
    });

    expect(wrapper.find("input").attributes("maxlength")).toBe("10");
  });
});
