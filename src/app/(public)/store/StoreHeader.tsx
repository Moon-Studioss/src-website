"use client";

import { BottomTabBar } from "@/components/BottomTabBar";
import Navbar from "@/components/Navbar";
import { useStore } from "./StoreContext";

// The site pill with the current section marked. The category strip sits under a category's title (CategoryView.tsx).
// The cart opens from the floating bar (Cart.tsx).
export function StoreHeader() {
  return <Navbar active={useStore().section === "3d" ? "/store?s=3d" : "/store"} />;
}

// The phone dock, with Store or Printables marked. Last thing on the page: it also adds the space it covers.
export function StoreDock() {
  return <BottomTabBar section={useStore().section} />;
}
