import { Container } from "@/components/ui/Container";

export default function RestaurantLoading() {
  return (
    <main id="main" role="status" aria-label="Loading restaurant">
      <Container className="pb-12 pt-14 sm:pt-20">
        <div className="skeleton h-3 w-24 rounded-full" />
        <div className="skeleton mt-5 h-14 w-2/3 max-w-xl rounded-xl" />
        <div className="mt-12 grid grid-cols-2 gap-6 sm:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="skeleton h-14 rounded-lg" />
          ))}
        </div>
      </Container>
      <Container className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="skeleton h-96 rounded-[2rem]" />
        <div className="skeleton h-96 rounded-[2rem]" />
      </Container>
    </main>
  );
}
