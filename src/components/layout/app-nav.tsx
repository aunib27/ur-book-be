"use client";

import { usePathname } from "next/navigation";
import { BottomNavView, SideNavView } from "./nav-views";

// Adds "which page am I on" to the navigation. Render these inside <Suspense>
// (the address of dynamic pages streams in); use the *View components with
// pathname={null} as the fallback.

export function BottomNav() {
  return <BottomNavView pathname={usePathname()} />;
}

export function SideNav() {
  return <SideNavView pathname={usePathname()} />;
}
