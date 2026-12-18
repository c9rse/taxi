import Image from "next/image";
import Link from "next/link";

import chatImg from "../images/chatyellow1.svg";
import ordersImg from "../images/orders1.svg";
import plusImg from "../images/plus1.svg";
import referenceImg from "../images/reference1.svg";

export const dynamic = "force-dynamic";

const sections = [
  {
    href: "/orders",
    title: "График водителей",
    text: "Смены парка\nСтатус водителя\nИтоги дня",
    img: ordersImg,
  },
  {
    href: "/orders/new",
    title: "Назначить смену",
    text: "Дата смены\nВодитель\nАвтомобиль и тариф",
    img: plusImg,
  },
  {
    href: "/reference",
    title: "Справочник",
    text: "Водители\nАвтомобили\nТарифы и города",
    img: referenceImg,
  },
  {
    href: "/chat",
    title: "Чат-ассистент",
    text: "Вопрос словами\nВызов инструмента\nОтвет модели",
    img: chatImg,
  },
];

export default function HomePage() {
  return (
    <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {sections.map((section) => (
        <Link
          key={section.href}
          href={section.href}
          className="card flex min-h-52 flex-col items-center justify-center gap-4 py-6 text-center hover:border-black"
        >
          <Image
            src={section.img}
            alt={section.title}
            width={64}
            height={64}
            className="h-16 w-16"
          />
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-slate-900">
              {section.title}
            </h3>
            <p className="mt-1 text-sm leading-tight whitespace-pre-line text-slate-600">
              {section.text}
            </p>
          </div>
        </Link>
      ))}
    </section>
  );
}