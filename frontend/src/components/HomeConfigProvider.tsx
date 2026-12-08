"use client";

import type { ReactNode } from "react";
import { HomeConfigContext, mergeHomeConfig, type HomeSiteConfig } from "@/lib/home-config";

export function HomeConfigProvider({
  initialRemoteConfig,
  children,
}: {
  initialRemoteConfig: Partial<HomeSiteConfig> | null;
  children: ReactNode;
}) {
  const merged = mergeHomeConfig(initialRemoteConfig);
  return <HomeConfigContext.Provider value={merged}>{children}</HomeConfigContext.Provider>;
}
