import { BookUser, Building2, House, Plus, UserRound } from "lucide-react";

const HOME = { to: "/", label: "Home", icon: House };

const DIRECTORY = { to: "/businesses", label: "Directory", icon: Building2 };
const CONTACTS = {
  to: "/profile?tab=contacts",
  label: "Contacts",
  icon: BookUser,
};
const ADD = { to: "/businesses/new", label: "Add", icon: Plus };
const PROFILE = { to: "/profile", label: "My profile", icon: UserRound };

/** Links in the top bar on computers. */
export const TOP_NAV = [HOME, DIRECTORY, CONTACTS, PROFILE];

/** Tabs along the bottom of the screen on phones. */
export const BOTTOM_TABS = [HOME, DIRECTORY, ADD, CONTACTS, PROFILE];

/** Contacts and My profile share a page, so the tab in the URL decides. */
export function isActive(
  pathname: string,
  search: string,
  to: string,
): boolean {
  const onContacts =
    pathname === "/profile" &&
    new URLSearchParams(search).get("tab") === "contacts";
  if (to === CONTACTS.to) return onContacts;
  if (to === PROFILE.to) return pathname === "/profile" && !onContacts;
  if (to === DIRECTORY.to && pathname !== ADD.to) {
    return pathname === to || pathname.startsWith(`${to}/`);
  }
  return pathname === to;
}