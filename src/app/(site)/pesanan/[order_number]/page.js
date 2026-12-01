import OrderView from "@/components/order/OrderView";

export const metadata = { title: "Pesanan", robots: { index: false, follow: false } };

export default function OrderPage({ params }) {
  return <OrderView orderNumber={decodeURIComponent(params.order_number).toUpperCase()} />;
}
