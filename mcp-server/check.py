"""Приёмочный клиент MCP-сервера.

Проверяет авторизацию, инструменты, ресурсы, шаблон ресурса и промпты.
Запускается при работающем сервере:

    .\\.venv\\Scripts\\python.exe check.py
"""

from __future__ import annotations

import asyncio
import os
import sys
from datetime import date, timedelta

import httpx2
from dotenv import load_dotenv
from mcp import ClientSession
from mcp.client.streamable_http import streamable_http_client

import db

load_dotenv()

URL = os.environ.get("MCP_URL", "http://127.0.0.1:8000/mcp")
TOKEN = os.environ.get("MCP_TOKEN", "").strip()

PASSED = 0
FAILED = 0


def ok(message: str) -> None:
    global PASSED
    PASSED += 1
    print(f"[OK] {message}")


def fail(message: str) -> None:
    global FAILED
    FAILED += 1
    print(f"[FAIL] {message}")


def text_of(result: object) -> str:
    items = getattr(result, "contents", None) or getattr(result, "content", None) or []
    parts = []
    for item in items:
        text = getattr(item, "text", None)
        if text:
            parts.append(text)
    return "\n".join(parts)


async def check_unauthorized() -> None:
    async with httpx2.AsyncClient(timeout=10) as client:
        response = await client.post(
            URL,
            json={
                "jsonrpc": "2.0",
                "id": 1,
                "method": "initialize",
                "params": {
                    "protocolVersion": "2025-11-25",
                    "capabilities": {},
                    "clientInfo": {"name": "check", "version": "1.0"},
                },
            },
            headers={"Accept": "application/json, text/event-stream"},
        )
    if response.status_code == 401:
        ok("запрос без токена получает 401")
    else:
        fail(f"без токена ожидался 401, получен {response.status_code}")


def parse_order_id(text: str) -> int | None:
    for token in text.replace("#", " #").split():
        if token.startswith("#") and token[1:].isdigit():
            return int(token[1:])
    return None


async def create_test_order(session: ClientSession) -> tuple[int, str] | None:
    """Создаёт временный наряд на свободную дату и возвращает его номер и дату."""
    base = date(2030, 1, 1)
    for offset in range(400):
        shift_date = (base + timedelta(days=offset)).isoformat()
        for vehicle_id in (1, 2, 4, 5):
            result = await session.call_tool(
                "assign_shift",
                {
                    "driver_id": 1,
                    "vehicle_id": vehicle_id,
                    "tariff_id": 2,
                    "shift_date": shift_date,
                    "shift_code": "day",
                    "notes": "Временный наряд, созданный check.py.",
                },
            )
            if not result.is_error:
                new_id = parse_order_id(text_of(result))
                if new_id is not None:
                    return new_id, shift_date
    return None


async def check_authorized() -> None:
    headers = {"Authorization": f"Bearer {TOKEN}"}
    async with httpx2.AsyncClient(headers=headers, timeout=30) as http_client:
        async with streamable_http_client(URL, http_client=http_client) as (
            read_stream,
            write_stream,
        ):
            async with ClientSession(read_stream, write_stream) as session:
                removed = db.cleanup_test_orders()
                if removed:
                    print(f"(удалено временных нарядов прошлых запусков: {removed})")

                info = await session.initialize()
                ok(
                    f"подключение к {info.server_info.name} "
                    f"{info.server_info.version}"
                )

                tools = await session.list_tools()
                names = sorted(tool.name for tool in tools.tools)
                if 6 <= len(names) <= 9:
                    ok(f"инструментов {len(names)}: {', '.join(names)}")
                else:
                    fail(f"ожидалось 6–9 инструментов, получено {len(names)}")

                destructive = [
                    tool.name
                    for tool in tools.tools
                    if tool.annotations and tool.annotations.destructive_hint
                ]
                if destructive:
                    ok(f"необратимые инструменты помечены: {', '.join(destructive)}")
                else:
                    fail("нет инструмента с destructiveHint")

                search = await session.call_tool(
                    "search_orders", {"query": "Иванов", "limit": 5}
                )
                search_text = text_of(search)
                if "Иванов" in search_text and "наряд" in search_text:
                    ok("search_orders находит наряд водителя в SQLite")
                else:
                    fail(f"search_orders не нашёл наряд Иванова: {search_text}")

                empty = await session.call_tool(
                    "search_orders", {"query": "нет такого наряда 12345"}
                )
                if text_of(empty) == "Наряды не найдены.":
                    ok("пустой поиск возвращает текст «Наряды не найдены.»")
                else:
                    fail(f"пустой поиск вернул неожиданный результат: {text_of(empty)}")

                by_status = await session.call_tool(
                    "search_orders", {"status": "open"}
                )
                by_status_text = text_of(by_status)
                if (
                    not by_status.is_error
                    and "смена открыта" in by_status_text
                    and "Сидоров" in by_status_text
                ):
                    ok("search_orders фильтрует наряды по статусу")
                else:
                    fail(f"фильтр по статусу не сработал: {by_status_text}")

                by_date = await session.call_tool(
                    "search_orders", {"date": "2026-12-12"}
                )
                by_date_text = text_of(by_date)
                if not by_date.is_error and "Кузнецов" in by_date_text:
                    ok("search_orders фильтрует наряды по дате")
                else:
                    fail(f"фильтр по дате не сработал: {by_date_text}")

                listing = await session.call_tool("search_orders", {"limit": 50})
                if "Волков" in text_of(listing):
                    ok("search_orders без запроса отдаёт все наряды")
                else:
                    fail(f"список нарядов не получен: {text_of(listing)}")

                created = await create_test_order(session)
                if created is None:
                    fail("assign_shift не смог создать временный наряд")
                    return
                new_id, shift_date = created
                ok(f"assign_shift назначил смену, наряд #{new_id} на {shift_date}")

                prescription = await session.call_tool(
                    "add_prescription",
                    {
                        "order_id": new_id,
                        "text": "Пройти инструктаж перед выходом на линию.",
                    },
                )
                if not prescription.is_error and "Предписание №" in text_of(prescription):
                    ok("add_prescription добавляет предписание к наряду")
                else:
                    fail(f"add_prescription не сработал: {text_of(prescription)}")

                breakdown = await session.call_tool(
                    "mark_breakdown",
                    {
                        "order_id": new_id,
                        "description": "Проверка mark_breakdown из check.py.",
                    },
                )
                breakdown_text = text_of(breakdown)
                if not breakdown.is_error and "Поломка отмечена" in breakdown_text:
                    ok(f"mark_breakdown отмечает поломку по наряду #{new_id}")
                else:
                    fail(f"mark_breakdown не сработал: {breakdown_text}")

                closed = await session.call_tool(
                    "close_shift",
                    {"order_id": new_id, "trips": 7, "distance_km": 54.5},
                )
                closed_text = text_of(closed)
                if (
                    not closed.is_error
                    and "выручка" in closed_text
                    and "необратима" in closed_text
                ):
                    ok("close_shift закрывает смену и считает выручку")
                else:
                    fail(f"close_shift не закрыл смену: {closed_text}")

                twice = await session.call_tool(
                    "close_shift",
                    {"order_id": new_id, "trips": 0, "distance_km": 0},
                )
                if twice.is_error and "Повторное закрытие" in text_of(twice):
                    ok("повторное закрытие смены невозможно")
                else:
                    fail(f"повторное закрытие прошло: {text_of(twice)}")

                bad = await session.call_tool("get_order", {"order_id": 999999})
                if bad.is_error and "не найден" in text_of(bad):
                    ok("get_order возвращает ToolError по-русски")
                else:
                    fail(f"get_order не вернул ожидаемую ошибку: {text_of(bad)}")

                stats = await session.call_tool("get_stats", {})
                stats_text = text_of(stats)
                if (
                    not stats.is_error
                    and "Загрузка автомобилей" in stats_text
                    and "Иванов" in stats_text
                ):
                    ok("get_stats считает загрузку и выручку")
                else:
                    fail(f"get_stats не сработал: {stats_text}")

                resources = await session.list_resources()
                uris = {str(resource.uri) for resource in resources.resources}
                if {"taxi://orders", "taxi://reference"} <= uris:
                    ok("ресурсы taxi://orders и taxi://reference доступны")
                else:
                    fail(f"не найдены обязательные ресурсы: {uris}")

                templates = await session.list_resource_templates()
                template_uris = {
                    template.uri_template
                    for template in templates.resource_templates
                }
                if "taxi://orders/{order_id}" in template_uris:
                    ok("шаблон ресурса taxi://orders/{order_id} зарегистрирован")
                else:
                    fail(f"шаблон ресурса наряда не найден: {template_uris}")

                orders = await session.read_resource("taxi://orders")
                if "Иванов" in text_of(orders):
                    ok("ресурс нарядов отдаёт данные парка")
                else:
                    fail(f"ресурс нарядов пуст: {text_of(orders)}")

                reference = await session.read_resource("taxi://reference")
                reference_text = text_of(reference)
                if "Эконом" in reference_text and "economy" in reference_text:
                    ok("ресурс taxi://reference отдаёт справочник")
                else:
                    fail(f"справочник не прочитан: {reference_text}")

                card = await session.read_resource("taxi://orders/1")
                if "Иванов" in text_of(card):
                    ok("шаблон ресурса отдаёт карточку наряда")
                else:
                    fail(f"карточка наряда не прочитана: {text_of(card)}")

                prompts = await session.list_prompts()
                prompt_names = {prompt.name for prompt in prompts.prompts}
                if prompt_names == {"driver_shift"}:
                    ok("промпт driver_shift доступен")
                else:
                    fail(f"ожидался только driver_shift, получены: {prompt_names}")

                prompt = await session.get_prompt(
                    "driver_shift", {"driver": "Иванов", "date": "2026-12-13"}
                )
                prompt_text = "\n".join(
                    message.content.text
                    for message in prompt.messages
                    if getattr(message.content, "text", None)
                )
                if "Иванов" in prompt_text:
                    ok("промпт driver_shift подставляет аргумент")
                else:
                    fail(f"промпт не содержит переданный аргумент: {prompt_text}")

                external = await session.call_tool(
                    "get_weather", {"city": "Москва"}
                )
                external_text = text_of(external)
                if external.is_error:
                    fail(f"внешняя погода вернула ошибку: {external_text}")
                elif "температура" in external_text:
                    ok("get_weather получает данные внешнего сервиса")
                else:
                    fail(f"погода вернула неожиданный результат: {external_text}")

                unknown_city = await session.call_tool(
                    "get_weather", {"city": "Атлантида"}
                )
                if unknown_city.is_error and "Неизвестный город" in text_of(unknown_city):
                    ok("get_weather отклоняет неизвестный город")
                else:
                    fail(f"неизвестный город принят: {text_of(unknown_city)}")


async def main() -> int:
    if not TOKEN:
        print("Не задан MCP_TOKEN (см. .env.example).")
        return 2
    print(f"Проверяю {URL}")
    await check_unauthorized()
    await check_authorized()
    removed = db.cleanup_test_orders()
    if removed:
        print(f"(удалено временных нарядов этого запуска: {removed})")
    print(f"\nИтого: успешно {PASSED}, ошибок {FAILED}")
    return 0 if FAILED == 0 else 1


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
