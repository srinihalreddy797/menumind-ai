import type { Metadata } from "next";

import { BackendOfflineHint, StatusPanel } from "@/components/feedback/StatusPanel";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { QrSheet } from "@/components/qr/QrSheet";
import { Container } from "@/components/ui/Container";
import { ApiError } from "@/lib/api/client";
import { listRestaurants } from "@/lib/api/restaurants";

export const metadata: Metadata = {
  title: "Table QR codes",
  description: "Print MenuMind QR codes for your restaurant's tables.",
  robots: { index: false },
};

export default async function QrCodesPage() {
  let restaurants;
  let error: ApiError | null = null;
  try {
    restaurants = await listRestaurants();
  } catch (caught) {
    error = caught instanceof ApiError ? caught : new ApiError("Unknown error", 500);
  }

  return (
    <>
      <div className="print:hidden">
        <SiteHeader />
      </div>
      <main id="main" className="pb-20 pt-28 print:p-0">
        <Container>
          <div className="print:hidden">
            <p className="eyebrow">For restaurants</p>
            <h1 className="mt-4 font-display text-5xl font-medium leading-none tracking-tight text-ink sm:text-6xl">
              Table QR codes
            </h1>
            <p className="mb-10 mt-5 max-w-xl leading-relaxed text-ink-muted">
              Print a code for each table. Guests scan it with their phone camera to open your menu,
              with their table number already filled in.
            </p>
          </div>

          {error ? (
            <StatusPanel
              tone="error"
              title={error.isUnreachable ? "The menu service is offline" : "Restaurants couldn't be loaded"}
              description={error.isUnreachable ? <BackendOfflineHint /> : "Please try again shortly."}
            />
          ) : restaurants && restaurants.length > 0 ? (
            <QrSheet restaurants={restaurants} />
          ) : (
            <StatusPanel title="No restaurants yet" description="Add menu items to backend/data/menu.json first." />
          )}
        </Container>
      </main>
    </>
  );
}
