import argparse
import base64
import json
import mimetypes
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.request
from datetime import date, datetime, time as datetime_time
from pathlib import Path
from zoneinfo import ZoneInfo
try:
    import winreg
except ImportError:
    winreg = None


INBOX = Path(r"C:\Users\thill\OneDrive\Desktop\Charcuterie Lab\AAAPinterestPosts")
REPO = Path(__file__).resolve().parents[1]
SITE = REPO / "charcuterielab"
SOCIAL_IMAGE_DIR = SITE / "public" / "images" / "social"
ROOT_SOCIAL_IMAGE_DIR = REPO / "public" / "images" / "social"
POSTED_DIR = INBOX / "_posted"
FAILED_DIR = INBOX / "_failed"
BUFFER_SCHEDULE_LOG = INBOX / "_buffer_schedule_log.json"
API_BASE = "https://api.pinterest.com/v5"
BUFFER_API_BASE = "https://api.buffer.com"
SITE_URL = "https://charcuterielab.com"
DEFAULT_BUFFER_PINTEREST_CHANNEL_ID = "69b884027be9f8b171626461"
DEFAULT_BUFFER_PINTEREST_BOARD_SERVICE_ID = "1083538060288692914"
DEFAULT_TIMEZONE = "America/Chicago"
DEFAULT_BUFFER_TIME_SLOTS = [
    "08:00",
    "09:00",
    "10:00",
    "11:00",
    "12:00",
    "13:00",
    "14:00",
    "15:00",
    "16:00",
    "17:00",
]
IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp"}
DEFAULT_DAILY_LIMIT = 10


def run(args, *, cwd=REPO, check=True):
    result = subprocess.run(
        args,
        cwd=cwd,
        text=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
    )
    if check and result.returncode != 0:
        raise RuntimeError(f"Command failed: {' '.join(args)}\n{result.stdout}")
    return result.stdout or ""


def get_user_env(name):
    value = os.environ.get(name)
    if value and value != "PASTE_TOKEN_HERE":
        return value

    if winreg is None:
        return None

    try:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, "Environment") as key:
            value, _ = winreg.QueryValueEx(key, name)
            if value and value != "PASTE_TOKEN_HERE":
                return value
    except OSError:
        return None

    return None


def parse_date_prefix(name):
    match = re.match(r"^(\d{2})(\d{2})(\d{4})_?(.+)$", name)
    if not match:
        return None

    day, month, year, raw_title = match.groups()
    try:
        publish_date = date(int(year), int(month), int(day))
    except ValueError:
        return None

    return publish_date, raw_title


def slugify(value):
    value = value.lower()
    value = re.sub(r"[_\s]+", "-", value)
    value = re.sub(r"[^a-z0-9-]", "", value)
    value = re.sub(r"-+", "-", value).strip("-")
    return value or "pin"


def title_from_name(value):
    return " ".join(part.capitalize() for part in re.split(r"[-_\s]+", value) if part)


def load_json(path):
    with path.open("r", encoding="utf-8-sig") as handle:
        return json.load(handle)


def load_text(path, fallback_title):
    lines = path.read_text(encoding="utf-8-sig").splitlines()
    data = {"title": fallback_title, "description": ""}
    body = []
    section = None
    section_lines = {"title": [], "description": [], "link": [], "alt_text": []}

    for line in lines:
        clean = line.strip()
        heading = re.match(r"^#{1,3}\s*(PIN TITLE|PIN DESCRIPTION|LINK|ALT TEXT)\b.*$", clean, re.I)
        if heading:
            label = heading.group(1).lower().replace("pin ", "").replace(" ", "_")
            section = label
            continue
        if re.match(r"^#{1,6}\s+\S+", clean):
            section = None
            continue

        if clean == "---":
            section = None
            continue

        if section:
            section_lines[section].append(line)
            continue

        if not clean:
            body.append("")
            continue

        pair = re.match(r"^(title|description|link|board_id|alt_text|image_url):\s*(.+)$", clean, re.I)
        if pair:
            data[pair.group(1).lower()] = pair.group(2).strip()
        else:
            body.append(line)

    if body and not data.get("description"):
        data["description"] = "\n".join(body).strip()

    for key, values in section_lines.items():
        value = "\n".join(values).strip()
        if value:
            data[key] = value

    return data


def clean_pin_description(description):
    lines = []
    for raw_line in str(description or "").splitlines():
        line = raw_line.strip()
        if not line:
            if lines and lines[-1]:
                lines.append("")
            continue
        if line.startswith("#"):
            continue
        line = re.sub(r"\s*//\s*https?://\S+", "", line).strip()
        line = re.sub(r"https?://\S+", "", line).strip()
        line = re.sub(r"(?:^|\s)#[A-Za-z0-9_]+", "", line).strip()
        if line:
            lines.append(line)
    return "\n".join(lines).strip()


def load_pin_data(item, default_board_id="", require_board=True):
    fallback_title = title_from_name(item["raw_name"])
    content_file = item["content_file"]
    if content_file is None:
        data = {"title": fallback_title, "description": fallback_title}
    elif content_file.suffix.lower() == ".json":
        data = load_json(content_file)
    else:
        data = load_text(content_file, fallback_title)

    title = str(data.get("title") or fallback_title).strip()
    description = clean_pin_description(data.get("description") or data.get("caption") or title)
    board_id = str(data.get("board_id") or default_board_id or "").strip()
    link = normalize_charcuterie_link(str(data.get("link") or "").strip())
    alt_text = str(data.get("alt_text") or "").strip()
    image_url = str(data.get("image_url") or "").strip()

    if require_board and not board_id:
        raise RuntimeError(f"{item['path'].name}: missing board_id and PINTEREST_BOARD_ID is not set.")
    if not image_url and item["image"] is None:
        raise RuntimeError(f"{item['path'].name}: missing image file or image_url.")

    return {
        "title": title,
        "description": description,
        "board_id": board_id,
        "link": link,
        "alt_text": alt_text,
        "image_url": image_url,
    }


def normalize_charcuterie_link(link):
    if not link:
        return link
    url_match = re.search(r"https?://[^\s#<>)]+", link)
    if url_match:
        link = url_match.group(0).rstrip(".,;:")
    if not re.match(r"^https://charcuterielab\.com/?", link, re.I):
        return link

    match = re.match(r"^(https://charcuterielab\.com)(/[^#?\s]*)?([?#][^\s]*)?$", link, re.I)
    if not match:
        return link

    base, path, suffix = match.groups()
    path = path or "/"
    suffix = suffix or ""
    if path == "/" or path.lower().startswith("/blog/"):
        return link
    return f"{base}/blog{path}{suffix}"


def find_image(paths, raw_name, content_stem=None):
    image_paths = [path for path in paths if path.suffix.lower() in IMAGE_EXTS]
    if not image_paths:
        return None

    if content_stem:
        exact_slugs = {slugify(f"Image_{content_stem}")}
        exact_slugs.add(slugify(f"Image_{re.sub(r'^(\d{8})_', r'\1', content_stem)}"))
        for image in sorted(image_paths):
            if slugify(image.stem) in exact_slugs:
                return image

    target_slug = slugify(raw_name)
    candidate_slugs = {target_slug, slugify(f"Image_{raw_name}")}
    pin_match = re.match(r"^pinterest(\d+)_(.+)$", raw_name, re.I)
    if pin_match:
        pin_number, topic = pin_match.groups()
        topic_first = re.split(r"[-_\s]+", topic)[0]
        candidate_slugs.add(slugify(f"{topic}{pin_number}"))
        candidate_slugs.add(slugify(f"Image_{topic}{pin_number}"))
        candidate_slugs.add(slugify(f"Pinterest{pin_number}_{topic}"))
        candidate_slugs.add(slugify(f"Image_Pinterest{pin_number}_{topic}"))
        candidate_slugs.add(slugify(f"Pinterest{pin_number}_{topic_first}"))
        candidate_slugs.add(slugify(f"Image_Pinterest{pin_number}_{topic_first}"))

    for image in sorted(image_paths):
        image_slug = slugify(image.stem)
        if image_slug in candidate_slugs:
            return image

    return sorted(image_paths)[0]


def media_source_from_image(image_path, image_url=None):
    if image_url:
        return {
            "source_type": "image_url",
            "url": image_url,
        }

    content_type = mimetypes.guess_type(str(image_path))[0] or "image/jpeg"
    if content_type == "image/jpg":
        content_type = "image/jpeg"

    data = base64.b64encode(image_path.read_bytes()).decode("ascii")
    return {
        "source_type": "image_base64",
        "content_type": content_type,
        "data": data,
    }


def discover_queue_items():
    items = []
    if not INBOX.exists():
        raise RuntimeError(f"Pinterest inbox does not exist: {INBOX}")

    for path in sorted(INBOX.iterdir()):
        if path.name.startswith("_"):
            continue

        if path.is_dir():
            parsed = parse_date_prefix(path.name)
            if not parsed:
                continue
            publish_date, raw_name = parsed
            files = [child for child in path.iterdir() if child.is_file()]
            content_file = next((file for file in files if file.name.lower() == "pin.json"), None)
            content_file = content_file or next((file for file in files if file.suffix.lower() == ".json"), None)
            content_file = content_file or next((file for file in files if file.suffix.lower() in {".md", ".markdown", ".txt"}), None)
            image = find_image(files, raw_name, path.name)
            items.append({
                "kind": "folder",
                "path": path,
                "date": publish_date,
                "raw_name": raw_name,
                "content_file": content_file,
                "image": image,
            })
            continue

        if path.suffix.lower() not in {".json", ".md", ".markdown", ".txt"}:
            continue

        parsed = parse_date_prefix(path.stem)
        if not parsed:
            continue
        publish_date, raw_name = parsed
        siblings = [child for child in INBOX.iterdir() if child.is_file() and child != path]
        image = find_image(siblings, raw_name, path.stem)
        items.append({
            "kind": "file",
            "path": path,
            "date": publish_date,
            "raw_name": raw_name,
            "content_file": path,
            "image": image,
        })

    return items


def normalize_pin(item, default_board_id):
    data = load_pin_data(item, default_board_id, require_board=True)

    pin = {
        "board_id": data["board_id"],
        "title": data["title"][:100],
        "description": data["description"][:800],
        "media_source": media_source_from_image(item["image"], data["image_url"]),
    }
    if data["link"]:
        pin["link"] = data["link"]
    if data["alt_text"]:
        pin["alt_text"] = data["alt_text"][:500]

    return pin


def pinterest_request(method, endpoint, token, payload=None):
    body = None
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
    }
    if payload is not None:
        body = json.dumps(payload).encode("utf-8")

    request = urllib.request.Request(
        f"{API_BASE}{endpoint}",
        data=body,
        headers=headers,
        method=method,
    )
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            text = response.read().decode("utf-8")
            return json.loads(text) if text else {}
    except urllib.error.HTTPError as exc:
        details = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Pinterest API error {exc.code}: {details}") from exc


def graphql_request(query, token, variables=None):
    payload = {"query": query}
    if variables:
        payload["variables"] = variables
    request = urllib.request.Request(
        BUFFER_API_BASE,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
            "User-Agent": "CharcuterieLabBufferAutomation/1.0",
            "Accept": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            result = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        details = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Buffer API error {exc.code}: {details}") from exc

    if result.get("errors"):
        raise RuntimeError(f"Buffer API error: {json.dumps(result['errors'])}")
    return result.get("data") or {}


def public_image_name(item):
    source = item["image"]
    if not source:
        return ""
    stem = slugify(item["path"].stem)
    return f"{stem}{source.suffix.lower()}"


def stage_public_images(items):
    SOCIAL_IMAGE_DIR.mkdir(parents=True, exist_ok=True)
    ROOT_SOCIAL_IMAGE_DIR.mkdir(parents=True, exist_ok=True)
    staged = []
    for item in items:
        if not item["image"]:
            continue
        for directory in (SOCIAL_IMAGE_DIR, ROOT_SOCIAL_IMAGE_DIR):
            destination = directory / public_image_name(item)
            shutil.copy2(item["image"], destination)
            staged.append(destination)

    if not staged:
        return "No local images needed public hosting."

    run(["git", "pull", "--ff-only", "origin", "main"])
    run(["git", "add", "charcuterielab/public/images/social", "public/images/social"])
    status = run(["git", "status", "--short", "--", "charcuterielab/public/images/social", "public/images/social"]).strip()
    if not status:
        return "Public social images already up to date."

    run(["git", "commit", "-m", "Publish social images for Buffer"])
    run(["git", "push", "origin", "main"])
    return f"Published {len(staged)} social image(s) to GitHub."


def buffer_text(data):
    limit = 500
    description = data["description"].strip()
    if len(description) > limit:
        description = description[: limit - 3].rstrip() + "..."
    return description


def buffer_image_url(item, data):
    if data["image_url"]:
        return data["image_url"]
    return f"https://raw.githubusercontent.com/CharcuterieLab/charcuterielab/main/public/images/social/{public_image_name(item)}"


def public_image_ready(url):
    request = urllib.request.Request(
        url,
        method="HEAD",
        headers={"User-Agent": "CharcuterieLabBufferPlanner/1.0"},
    )
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            return 200 <= response.status < 300
    except Exception:
        return False


def wait_for_public_images(items, messages, timeout_seconds=180):
    pending = {}
    for item in items:
        data = load_pin_data(item, require_board=False)
        if data["image_url"]:
            continue
        pending[item["path"].name] = buffer_image_url(item, data)

    if not pending:
        return

    deadline = time.time() + timeout_seconds
    while pending and time.time() < deadline:
        for name, url in list(pending.items()):
            if public_image_ready(url):
                messages.append(f"Image is live for {name}: {url}")
                del pending[name]
        if pending:
            time.sleep(10)

    if pending:
        missing = ", ".join(f"{name} ({url})" for name, url in pending.items())
        raise RuntimeError(f"Timed out waiting for public image URL(s): {missing}")


def buffer_time_slots():
    raw = get_user_env("BUFFER_PINTEREST_TIME_SLOTS")
    if not raw:
        return DEFAULT_BUFFER_TIME_SLOTS

    slots = []
    for value in raw.split(","):
        value = value.strip()
        if re.match(r"^\d{1,2}:\d{2}$", value):
            slots.append(value)
    return slots or DEFAULT_BUFFER_TIME_SLOTS


def buffer_due_at(item, index_for_date):
    slots = buffer_time_slots()
    if index_for_date < len(slots):
        slot = slots[index_for_date]
    else:
        last_hour, last_minute = [int(part) for part in slots[-1].split(":", 1)]
        overflow_hour = min(23, last_hour + (index_for_date - len(slots) + 1))
        slot = f"{overflow_hour:02d}:{last_minute:02d}"
    hour, minute = [int(part) for part in slot.split(":", 1)]
    tz = ZoneInfo(get_user_env("BUFFER_PINTEREST_TIMEZONE") or DEFAULT_TIMEZONE)
    local_dt = datetime.combine(item["date"], datetime_time(hour, minute), tzinfo=tz)
    return local_dt.astimezone(ZoneInfo("UTC")).isoformat().replace("+00:00", "Z")


def load_buffer_schedule_log():
    if not BUFFER_SCHEDULE_LOG.exists():
        return {}
    try:
        with BUFFER_SCHEDULE_LOG.open("r", encoding="utf-8-sig") as handle:
            data = json.load(handle)
            return data if isinstance(data, dict) else {}
    except (OSError, json.JSONDecodeError):
        return {}


def save_buffer_schedule_log(log):
    BUFFER_SCHEDULE_LOG.parent.mkdir(parents=True, exist_ok=True)
    with BUFFER_SCHEDULE_LOG.open("w", encoding="utf-8") as handle:
        json.dump(log, handle, indent=2, sort_keys=True)


def slot_from_due_at(due_at, timezone_name=None):
    if not due_at:
        return None, None
    tz = ZoneInfo(timezone_name or get_user_env("BUFFER_PINTEREST_TIMEZONE") or DEFAULT_TIMEZONE)
    try:
        scheduled = datetime.fromisoformat(due_at.replace("Z", "+00:00")).astimezone(tz)
    except ValueError:
        return None, None
    return scheduled.date().isoformat(), f"{scheduled.hour:02d}:{scheduled.minute:02d}"


def logged_schedule_slots(log):
    slots = {}
    for key, entries in log.items():
        if isinstance(entries, dict):
            entries = [entries]
        if not isinstance(entries, list):
            continue
        for entry in entries:
            if not isinstance(entry, dict):
                continue
            date_key, slot = slot_from_due_at(entry.get("due_at"))
            if date_key and slot:
                slots.setdefault(date_key, set()).add(slot)
            elif key:
                slots.setdefault(key, set())
    return slots


def record_buffer_schedule(log, item, due_at, post_id):
    key = item["date"].isoformat()
    entries = log.setdefault(key, [])
    if not isinstance(entries, list):
        entries = []
        log[key] = entries
    entries.append({
        "file": item["path"].name,
        "due_at": due_at,
        "post_id": post_id,
        "recorded_at": datetime.now(ZoneInfo("UTC")).isoformat().replace("+00:00", "Z"),
    })


def buffer_organization_id(token):
    configured = get_user_env("BUFFER_ORGANIZATION_ID")
    if configured:
        return configured

    query = """
    query GetOrganizations {
      account {
        organizations {
          id
          name
        }
      }
    }
    """
    result = graphql_request(query, token)
    organizations = ((result.get("account") or {}).get("organizations") or [])
    if not organizations:
        raise RuntimeError("Buffer account did not return any organizations. Set BUFFER_ORGANIZATION_ID manually.")
    return organizations[0]["id"]


def buffer_existing_scheduled_slots(channel_id, token):
    organization_id = buffer_organization_id(token)
    query = """
    query GetScheduledPosts($organizationId: OrganizationId!, $channelId: ChannelId!, $after: String) {
      posts(
        first: 100,
        after: $after,
        input: {
          organizationId: $organizationId,
          sort: [{ field: dueAt, direction: asc }, { field: createdAt, direction: desc }],
          filter: { status: [scheduled], channelIds: [$channelId] }
        }
      ) {
        edges {
          node {
            id
            dueAt
            channelId
          }
        }
        pageInfo {
          hasNextPage
          endCursor
        }
      }
    }
    """
    tz = ZoneInfo(get_user_env("BUFFER_PINTEREST_TIMEZONE") or DEFAULT_TIMEZONE)
    slots = {}
    after = None

    while True:
        result = graphql_request(query, token, {
            "organizationId": organization_id,
            "channelId": channel_id,
            "after": after,
        })
        posts = result.get("posts") or {}
        for edge in posts.get("edges") or []:
            node = edge.get("node") or {}
            due_at = node.get("dueAt")
            if not due_at:
                continue
            key, slot = slot_from_due_at(due_at, str(tz))
            if key and slot:
                slots.setdefault(key, set()).add(slot)

        page_info = posts.get("pageInfo") or {}
        if not page_info.get("hasNextPage"):
            break
        after = page_info.get("endCursor")
        if not after:
            break

    return slots


def next_buffer_due_at(item, occupied_slots):
    slots = buffer_time_slots()
    date_key = item["date"].isoformat()
    occupied = occupied_slots.setdefault(date_key, set())

    chosen = None
    if occupied:
        latest = max(occupied)
        latest_hour, latest_minute = [int(part) for part in latest.split(":", 1)]
        for hour in range(latest_hour + 1, 24):
            candidate = f"{hour:02d}:{latest_minute:02d}"
            if candidate not in occupied:
                chosen = candidate
                break
    else:
        for slot in slots:
            if slot not in occupied:
                chosen = slot
                break

    if chosen is None:
        last_hour, last_minute = [int(part) for part in slots[-1].split(":", 1)]
        for hour in range(last_hour + 1, 24):
            candidate = f"{hour:02d}:{last_minute:02d}"
            if candidate not in occupied:
                chosen = candidate
                break

    if chosen is None:
        chosen = slots[-1]

    occupied.add(chosen)
    hour, minute = [int(part) for part in chosen.split(":", 1)]
    tz = ZoneInfo(get_user_env("BUFFER_PINTEREST_TIMEZONE") or DEFAULT_TIMEZONE)
    local_dt = datetime.combine(item["date"], datetime_time(hour, minute), tzinfo=tz)
    return local_dt.astimezone(ZoneInfo("UTC")).isoformat().replace("+00:00", "Z")


def create_buffer_post(item, channel_id, token, due_at=None):
    data = load_pin_data(item, require_board=False)
    image_url = buffer_image_url(item, data)
    text = buffer_text(data)
    mutation = """
    mutation CreatePinterestPost($input: CreatePostInput!) {
      createPost(input: $input) {
        ... on PostActionSuccess {
          post {
            id
            text
            dueAt
          }
        }
        ... on MutationError {
          message
        }
      }
    }
    """
    variables = {
        "input": {
            "text": text,
            "channelId": channel_id,
            "schedulingType": "automatic",
            "mode": "customScheduled" if due_at else "addToQueue",
            "assets": {
                "images": [
                    {"url": image_url}
                ]
            },
            "metadata": {
                "pinterest": {
                    "title": data["title"][:100],
                    "url": data["link"] or SITE_URL,
                    "boardServiceId": (
                        get_user_env("BUFFER_PINTEREST_BOARD_SERVICE_ID")
                        or data["board_id"]
                        or DEFAULT_BUFFER_PINTEREST_BOARD_SERVICE_ID
                    ),
                }
            },
        }
    }
    if due_at:
        variables["input"]["dueAt"] = due_at

    try:
        result = graphql_request(mutation, token, variables)
    except RuntimeError as exc:
        if due_at and is_buffer_planned_day_limit(str(exc)):
            return create_buffer_queue_fallback(mutation, variables, token, str(exc))
        raise

    response = result.get("createPost") or {}
    if response.get("message"):
        message = response["message"]
        if due_at and is_buffer_planned_day_limit(message):
            return create_buffer_queue_fallback(mutation, variables, token, message)
        raise RuntimeError(message)
    post = response.get("post") or {}
    return post.get("id", "created"), post.get("dueAt") or due_at, None


def create_buffer_queue_fallback(mutation, variables, token, original_message):
    variables["input"]["mode"] = "addToQueue"
    variables["input"].pop("dueAt", None)
    retry_result = graphql_request(mutation, token, variables)
    retry_response = retry_result.get("createPost") or {}
    if retry_response.get("message"):
        raise RuntimeError(retry_response["message"])
    retry_post = retry_response.get("post") or {}
    return retry_post.get("id", "created"), retry_post.get("dueAt"), original_message


def is_buffer_planned_day_limit(message):
    normalized = message.lower()
    return "planned" in normalized and "per day" in normalized


def list_boards(token):
    result = pinterest_request("GET", "/boards?page_size=100", token)
    boards = result.get("items", [])
    if not boards:
        print("No boards returned.")
        return
    for board in boards:
        print(f"{board.get('id')}\t{board.get('name')}")


def move_completed(item):
    POSTED_DIR.mkdir(parents=True, exist_ok=True)
    destination = POSTED_DIR / item["path"].name
    if destination.exists():
        suffix = time.strftime("%Y%m%d%H%M%S")
        destination = POSTED_DIR / f"{item['path'].stem}-{suffix}{item['path'].suffix}"

    shutil.move(str(item["path"]), str(destination))

    if item["kind"] == "file" and item["image"] and item["image"].exists():
        image_destination = POSTED_DIR / item["image"].name
        if image_destination.exists():
            suffix = time.strftime("%Y%m%d%H%M%S")
            image_destination = POSTED_DIR / f"{item['image'].stem}-{suffix}{item['image'].suffix}"
        shutil.move(str(item["image"]), str(image_destination))


def main():
    parser = argparse.ArgumentParser(description="Publish or schedule Pinterest pins from a local queue folder.")
    parser.add_argument("--dry-run", action="store_true", help="Show due pins without publishing.")
    parser.add_argument("--list-boards", action="store_true", help="Print Pinterest board IDs for the token.")
    parser.add_argument("--buffer", action="store_true", help="Send due pins to the Buffer Pinterest queue.")
    parser.add_argument(
        "--schedule-all",
        action="store_true",
        help="With --buffer, schedule every queued file for the date in its filename, including future dates.",
    )
    parser.add_argument("--limit", type=int, default=None, help="Maximum pins to publish in this run.")
    args = parser.parse_args()

    token = get_user_env("PINTEREST_ACCESS_TOKEN")
    default_board_id = get_user_env("PINTEREST_BOARD_ID")
    buffer_token = get_user_env("BUFFER_API_KEY")
    buffer_channel_id = get_user_env("BUFFER_PINTEREST_CHANNEL_ID") or DEFAULT_BUFFER_PINTEREST_CHANNEL_ID
    daily_limit = args.limit or int(get_user_env("PINTEREST_DAILY_LIMIT") or DEFAULT_DAILY_LIMIT)

    if args.list_boards:
        if not token:
            raise RuntimeError("PINTEREST_ACCESS_TOKEN is not set.")
        list_boards(token)
        return

    queue = []
    messages = []
    for item in discover_queue_items():
        if not args.schedule_all and item["date"] > date.today():
            messages.append(f"Waiting {item['path'].name}: publish date is {item['date'].isoformat()}")
            continue
        queue.append(item)

    if not queue:
        messages.append("No Pinterest pins found to process.")
        print("\n".join(messages))
        return

    if args.buffer and not buffer_token and not args.dry_run:
        raise RuntimeError("BUFFER_API_KEY is not set.")

    if not args.buffer and not token and not args.dry_run:
        raise RuntimeError("PINTEREST_ACCESS_TOKEN is not set.")

    to_publish = queue[: args.limit] if args.limit else queue
    if not args.schedule_all and args.limit is None:
        to_publish = queue[:daily_limit]

    if args.buffer and not args.dry_run:
        messages.append(stage_public_images(to_publish))
        wait_for_public_images(to_publish, messages)

    published = 0
    buffer_schedule_log = load_buffer_schedule_log()
    buffer_occupied_slots = {}
    if args.buffer and args.schedule_all and buffer_token and buffer_channel_id:
        try:
            buffer_occupied_slots = buffer_existing_scheduled_slots(buffer_channel_id, buffer_token)
            existing_total = sum(len(value) for value in buffer_occupied_slots.values())
            if existing_total:
                messages.append(f"Found {existing_total} occupied Pinterest time slot(s) in Buffer; appending one hour after the latest post on each day.")
        except Exception as exc:
            messages.append(f"Warning: could not read existing Buffer schedule; using local schedule log only. {exc}")
            buffer_occupied_slots = logged_schedule_slots(buffer_schedule_log)

    scheduled_any = False
    for item in to_publish:
        if args.buffer:
            data = load_pin_data(item, require_board=False)
            due_at = None
            if args.schedule_all:
                due_at = next_buffer_due_at(item, buffer_occupied_slots)
                scheduled_any = True

            if args.dry_run:
                schedule_note = f" for {due_at}" if due_at else ""
                messages.append(
                    f"Buffer{schedule_note}: {item['path'].name}: {data['title']} -> {data['link'] or SITE_URL} -> channel {buffer_channel_id}"
                )
                continue

            post_id, scheduled_due_at, queue_fallback_message = create_buffer_post(item, buffer_channel_id, buffer_token, due_at)
            if scheduled_due_at:
                record_buffer_schedule(buffer_schedule_log, item, scheduled_due_at, post_id)
            published += 1
            schedule_note = f" for {scheduled_due_at}" if scheduled_due_at else ""
            if queue_fallback_message:
                messages.append(
                    f"Buffer planned-date limit hit for {item['path'].name}; added it to the normal Buffer queue instead. Original Buffer message: {queue_fallback_message}"
                )
            messages.append(f"Queued {item['path'].name} in Buffer{schedule_note}: post {post_id}")
            move_completed(item)
            time.sleep(2)
            continue

        pin = normalize_pin(item, default_board_id)
        if args.dry_run:
            messages.append(f"Due {item['path'].name}: {pin['title']} -> {pin.get('link') or SITE_URL} -> board {pin['board_id']}")
            continue

        result = pinterest_request("POST", "/pins", token, pin)
        published += 1
        messages.append(f"Published {item['path'].name}: pin {result.get('id', 'created')}")
        move_completed(item)
        time.sleep(2)

    if args.buffer and not args.dry_run and scheduled_any:
        save_buffer_schedule_log(buffer_schedule_log)

    skipped = max(0, len(queue) - len(to_publish))
    if skipped:
        messages.append(f"Skipped {skipped} due pin(s) because daily limit is {daily_limit}.")

    if published:
        target = "Buffer Pinterest post(s)" if args.buffer else "Pinterest pin(s)"
        messages.append(f"Published {published} {target}.")

    print("\n".join(messages))


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        sys.exit(1)
