import Image from "next/image";
import Link from "next/link";

export const dynamic = "force-dynamic";

const sections = [
  {
    href: "/orders",
    title: "График водителей",
    text: "Смены парка" + "\n" + "Статус водителя" + "\n" + "Итоги дня",
    img: "/images/orders.svg",
  },
  {
    href: "/orders/new",
    title: "Назначить смену",
    text: "Дата смены" + "\n" + "Водитель" + "\n" + "Автомобиль и тариф",
    img: "/images/new.svg",
  },
  {
    href: "/reference",
    title: "Справочник",
    text: "Водители" + "\n" + "Автомобили" + "\n" + "Тарифы и города",
    img: "/images/reference.svg",
  },
  {
    href: "/chat",
    title: "Чат-ассистент",
    text: "Вопрос словами" + "\n" + "Вызов инструмента" + "\n" + "Ответ модели",
    img: "/images/chat-yellow.svg",
  },
];

export default function HomePage() {
  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {sections.map((section) => (
          <Link
            key={section.href}
            href={section.href}
            className="card flex flex-col items-center gap-4 text-center hover:border-black"
          >
            <Image
              src={section.img}
              alt=""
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

    </div>
  );
}
