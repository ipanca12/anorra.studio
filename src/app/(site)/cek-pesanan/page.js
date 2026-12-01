import TrackOrderForm from "@/components/TrackOrderForm";

export const metadata = { title: "Cek Pesanan" };

export default function TrackOrderPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-12 sm:py-16">
      <h1 className="text-center font-heading text-2xl font-medium uppercase sm:text-[32px]">Cek Pesanan</h1>
      <div className="mx-auto mb-12 mt-5 h-0.5 w-16 bg-ink" />
      <TrackOrderForm />
    </div>
  );
}
