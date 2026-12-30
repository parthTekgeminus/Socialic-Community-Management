import { BookUser, Building2, House, Plus, UserRound, Users } from "lucide-react";

const HOME = { to: "/", label: "Home", icon: House };
const DIRECTORY = { to: "/businesses", label: "Directory", icon: Building2 };
const MEMBERS = { to: "/members", label: "Members", icon: Users };
const CONTACTS = { to: "/contacts", label: "Contacts", icon: BookUser };
const ADD = { to: "/businesses/new", label: "Add", icon: Plus };
const MY_CARD = { to: "/profile", label: "My card", icon: UserRound };

/** Links in the top bar on computers. */
export const TOP_NAV = [HOME, DIRECTORY, MEMBERS, CONTACTS, MY_CARD];

/** Tabs along the bottom of the screen on phones. */
export const BOTTOM_TABS = [HOME, DIRECTORY, ADD, CONTACTS, MY_CARD];

/** A link stays highlighted on the pages inside it. */
export function isActive(pathname: string, to: string): boolean {
  if (pathname === to) return true;
  if (to === HOME.to || pathname === ADD.to) return false;
  return pathname.startsWith(`${to}/`);
}