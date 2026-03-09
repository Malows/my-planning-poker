// src/test/setup.ts
import { createTestingPinia } from "@pinia/testing";

// Create a testing pinia instance for all tests
global.pinia = createTestingPinia();
