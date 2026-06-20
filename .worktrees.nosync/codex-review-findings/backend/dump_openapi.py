import json
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.main import app

def dump_openapi():
    schema = app.openapi()
    with open("/tmp/openapi.json", "w") as f:
        json.dump(schema, f, indent=2)
    print("OpenAPI schema dumped to /tmp/openapi.json")

if __name__ == "__main__":
    dump_openapi()
