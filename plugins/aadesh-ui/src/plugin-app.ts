import type { definePluginApp } from "@get-bb/plugin-sdk/app";

/** The app object that definePluginApp hands to its setup function; each part registers on it. */
export type PluginApp = Parameters<Parameters<typeof definePluginApp>[0]>[0];
