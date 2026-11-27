"use client";

import { StatusPanel } from "@/components/feedback/StatusPanel";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

export default function RestaurantError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="main" className="py-20">
      <Container className="max-w-xl">
        <StatusPanel
          headingLevel={1}
          tone="error"
          title="Something went wrong"
          description="This part of the menu couldn't be shown. Please try again."
        >
          <Button onClick={reset}>Try again</Button>
        </StatusPanel>
      </Container>
    </main>
  );
}
