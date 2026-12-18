import { notFound } from "next/navigation";

import Chat from "../pages/Chat";
import NewOrder from "../pages/NewOrder";
import OrderCalc from "../pages/OrderCalc";
import OrderCard from "../pages/OrderCard";
import OrderClose from "../pages/OrderClose";
import Orders from "../pages/Orders";
import Reference from "../pages/Reference";

export const dynamic = "force-dynamic";

export default async function SlugPage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const path = slug.join("/");

  if (path === "chat") return <Chat />;
  if (path === "orders") return <Orders />;
  if (path === "orders/new") return <NewOrder />;
  if (path === "reference") return <Reference />;

  if (slug[0] === "orders" && slug.length === 2) {
    return <OrderCard id={slug[1]} />;
  }
  if (slug[0] === "orders" && slug.length === 3 && slug[2] === "calc") {
    return <OrderCalc id={slug[1]} />;
  }
  if (slug[0] === "orders" && slug.length === 3 && slug[2] === "close") {
    return <OrderClose id={slug[1]} />;
  }

  notFound();
}
