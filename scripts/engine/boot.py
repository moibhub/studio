"""Runs inside the browser. Starts the Django project on an empty in-memory
database and gives JavaScript one function: ask(method, url, token, body)."""

import json
import os
import platform
import sys

sys.path.insert(0, "/site")
os.environ.update(
    DJANGO_SETTINGS_MODULE="inventory_project.settings",
    SECRET_KEY="lives-in-one-browser-tab",
    DEBUG="False",
    PYTHON_DOTENV_DISABLED="1",
    DJANGO_ALLOW_ASYNC_UNSAFE="1",  # one visitor, one thread
)

from django.conf import settings  # noqa: E402

# The only two changes to the project's settings: the database lives in memory, and
# passwords, which never leave the tab, use a quick hash so the shop opens at once.
settings.DATABASES["default"]["NAME"] = ":memory:"
settings.PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]

import django  # noqa: E402

django.setup()

from django.core.management import call_command  # noqa: E402
from django.test import Client  # noqa: E402

# the project keeps its migrations out of git, so its tables are created from the models
call_command("migrate", run_syncdb=True, verbosity=0, interactive=False)
client = Client(raise_request_exception=False, HTTP_HOST="inventory.local")


def ask(method, url, token="", body=""):
    headers = {"HTTP_AUTHORIZATION": f"Token {token}"} if token else {}
    answer = client.generic(method, url, body, content_type="application/json", **headers)
    return json.dumps({"status": answer.status_code, "text": answer.content.decode()})


VERSIONS = json.dumps({"django": django.get_version(), "python": platform.python_version()})
