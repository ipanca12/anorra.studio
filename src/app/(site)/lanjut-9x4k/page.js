import CheckoutForm from "@/components/checkout/CheckoutForm";
import CheckoutSteps from "@/components/CheckoutSteps";

export const metadata = { title: "Checkout", robots: { index: false, follow: false } };

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-12 sm:py-16">
      <h1 className="text-center font-heading text-2xl font-medium uppercase sm:text-[32px]">Checkout</h1>
      <div className="mx-auto mb-8 mt-5 h-0.5 w-16 bg-ink" />
      <CheckoutSteps current={2} />
      <CheckoutForm />
    </div>
  );
}
