import re
from pathlib import Path
from app.schemas.wargame import Scene

def get_ts_scene_fields() -> set[str]:
    """Parse the TypeScript wargame.ts file to extract the fields of the Scene interface."""
    ts_path = Path(__file__).parent.parent.parent / "frontend" / "src" / "lib" / "wargame.ts"
    
    if not ts_path.exists():
        raise FileNotFoundError(f"TypeScript schema file not found at {ts_path}")
        
    content = ts_path.read_text(encoding="utf-8")
    
    # Extract the block defining the Scene interface
    match = re.search(r"export interface Scene \{(.*?)\}", content, re.DOTALL)
    if not match:
        raise ValueError("Could not find 'export interface Scene { ... }' in wargame.ts")
        
    interface_body = match.group(1)
    
    fields = set()
    for line in interface_body.splitlines():
        line = line.strip()
        # Ignore empty lines and comments
        if not line or line.startswith("//") or line.startswith("/*") or line.startswith("*"):
            continue
            
        # Match the field name, ignoring optional indicator `?` and type
        m = re.match(r"^([a-zA-Z0-9_]+)\??\s*:", line)
        if m:
            fields.add(m.group(1))
            
    return fields

def test_scene_schema_contract():
    """Assert that the Scene Pydantic model matches the Scene TypeScript interface."""
    ts_fields = get_ts_scene_fields()
    py_fields = set(Scene.model_fields.keys())
    
    missing_in_py = ts_fields - py_fields
    missing_in_ts = py_fields - ts_fields
    
    error_msg = []
    if missing_in_py:
        error_msg.append(f"Fields in TS but missing in Python: {missing_in_py}")
    if missing_in_ts:
        error_msg.append(f"Fields in Python but missing in TS: {missing_in_ts}")
        
    assert not error_msg, "Schema contract mismatch between Python and TypeScript:\n" + "\n".join(error_msg)
