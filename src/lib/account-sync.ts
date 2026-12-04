"use client";

import { useBuildSteps } from "./build-steps-store";

/** Load the account copy of the browser-first stores and send unsent changes. Call when signed in. */
export async function syncAccountStores(): Promise<void> {
  if (!useBuildSteps.persist.hasHydrated()) await useBuildSteps.persist.rehydrate();
  await useBuildSteps.getState().syncWithServer();
}
