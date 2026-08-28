import asyncio
import random
import uuid
from datetime import datetime, timedelta, timezone
from app.database import AsyncSessionLocal, engine, Base
from app.models.event import EventModel

SAMPLE_USERS = [
    "usr_alex_8471",
    "usr_sarah_2091",
    "usr_david_5182",
    "usr_elena_3910",
    "usr_liam_7723",
    "usr_maya_1904",
    "usr_noah_6619",
    "usr_olivia_4482",
]

SAMPLE_EVENTS = [
    {
        "event_type": "page_view",
        "payloads": [
            {"path": "/home", "referrer": "google.com", "browser": "Chrome", "device": "Desktop"},
            {"path": "/pricing", "referrer": "/home", "browser": "Safari", "device": "Mobile"},
            {"path": "/docs/api", "referrer": "/docs", "browser": "Firefox", "device": "Desktop"},
            {"path": "/features", "referrer": "twitter.com", "browser": "Chrome", "device": "Tablet"},
        ],
    },
    {
        "event_type": "user_login",
        "payloads": [
            {"method": "oauth_google", "status": "success", "ip_country": "US"},
            {"method": "oauth_github", "status": "success", "ip_country": "DE"},
            {"method": "email_password", "status": "success", "ip_country": "NP"},
            {"method": "sso_saml", "status": "success", "ip_country": "UK"},
        ],
    },
    {
        "event_type": "item_click",
        "payloads": [
            {"component": "cta_signup_button", "page": "/pricing", "button_id": "btn_primary_signup"},
            {"component": "nav_docs_link", "page": "/home", "button_id": "btn_nav_docs"},
            {"component": "export_csv_button", "page": "/dashboard", "button_id": "btn_export"},
        ],
    },
    {
        "event_type": "purchase",
        "payloads": [
            {"plan": "Pro Annual", "amount": 290.00, "currency": "USD", "payment_method": "stripe"},
            {"plan": "Enterprise Monthly", "amount": 999.00, "currency": "USD", "payment_method": "invoice"},
            {"plan": "Starter Monthly", "amount": 29.00, "currency": "USD", "payment_method": "paypal"},
        ],
    },
    {
        "event_type": "settings_update",
        "payloads": [
            {"setting": "dark_mode", "value": True, "section": "appearance"},
            {"setting": "two_factor_auth", "value": True, "section": "security"},
            {"setting": "webhook_url", "value": "https://api.myapp.com/events", "section": "integrations"},
        ],
    },
]


async def seed_events(count: int = 60):
    """Seed sample events uniformly distributed across the past 24 hours."""
    print(f"Seeding {count} realistic events across the last 24 hours...")
    
    # Ensure tables exist
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    now = datetime.now(timezone.utc)
    events_to_insert = []

    for _ in range(count):
        user = random.choice(SAMPLE_USERS)
        event_meta = random.choice(SAMPLE_EVENTS)
        event_type = event_meta["event_type"]
        payload = random.choice(event_meta["payloads"])
        
        # Distribute timestamp randomly across past 24 hours
        seconds_ago = random.randint(0, 24 * 3600)
        event_time = now - timedelta(seconds=seconds_ago)

        event = EventModel(
            id=uuid.uuid4(),
            user_id=user,
            event_type=event_type,
            payload=payload,
            timestamp=event_time,
        )
        events_to_insert.append(event)

    async with AsyncSessionLocal() as session:
        session.add_all(events_to_insert)
        await session.commit()

    print(f"Successfully seeded {count} events into PostgreSQL database.")


if __name__ == "__main__":
    asyncio.run(seed_events(75))
