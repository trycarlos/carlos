/**
 * @file Companion pages, pure: a Light app's record may name one site (`page`) that carlOS keeps in
 * a hidden frame for it, with a script of the app's bundle in it (docs/ARCHITECTURE.md, "Apps").
 * Here: which records have one, which hosts it may reach, and whose notifications it shows.
 */

import { MAX_ROUTE } from "./host-api.js";

/** @import { Installed } from "../../../backend/contract.ts" */

/** @typedef {{ entry: string, script: string, hosts: string[], opens?: string }} CompanionPage */

/** The permission an app needs to have one kept. */
export const PAGE_PERMISSION = "page";

/**
 * The record's page, when it is a Light app that names one and holds the permission; else null.
 * @param {Installed} record
 * @returns {CompanionPage | null}
 */
export const pageOf = (record) => {
  if (record.kind !== "light" || !record.granted.includes(PAGE_PERMISSION)) return null;
  const page = record.page;
  return page === undefined || page === null || !Array.isArray(page.hosts) || page.hosts.length === 0 ? null : page;
};

/**
 * Where a notification with this tag opens in the app, or undefined when the page names no place or
 * the route would be too long.
 * @param {Installed} record
 * @param {string} tag
 * @returns {string | undefined}
 */
export const noticeRoute = (record, tag) => {
  const page = pageOf(record);
  if (page === null || page.opens === undefined || tag === "") return undefined;
  const route = page.opens.replace("{tag}", () => encodeURIComponent(tag));
  return route.length > MAX_ROUTE ? undefined : route;
};

/**
 * Whether a host is one of a page's: "example.com" is that host alone, "*.example.com" any under it.
 * @param {string} host
 * @param {readonly string[]} hosts
 * @returns {boolean}
 */
export const reaches = (host, hosts) => {
  const name = host.toLowerCase();
  return hosts.some((one) => one.startsWith("*.") ? name.endsWith(one.slice(1)) && name.length > one.length - 1 : name === one);
};
