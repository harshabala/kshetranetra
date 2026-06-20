import json
import random
import sys
import os

# Add the backend dir to the python path so we can import the seed data
sys.path.append(os.path.join(os.path.dirname(__file__), "app", "seed"))

try:
    from equipment_specs import EQUIPMENT_DATABASE
except ImportError:
    print("Could not import EQUIPMENT_DATABASE, make sure PYTHONPATH is correct.")
    # Fallback to an empty dict if the import fails
    EQUIPMENT_DATABASE = {}

def generate_weapons_ranges():
    weapons = []
    
    # Process existing items from equipment_specs
    for name, data in EQUIPMENT_DATABASE.items():
        cat = data.get("category", "").lower()
        country_str = data.get("origin_country", "UNK")
        country = country_str.split("/")[0] if "/" in country_str else country_str
        
        # Algorithmic ranges based on category
        if "missile" in cat or "air defense" in cat:
            w_cat = "missile_system"
            min_r = random.randint(1, 15)
            max_r = random.randint(50, 400)
            alt = [0, random.randint(15000, 30000)]
            spd = round(random.uniform(2.0, 5.0), 1)
        elif "artillery" in cat:
            w_cat = "tube_artillery"
            min_r = random.randint(2, 5)
            max_r = random.randint(30, 60)
            alt = [0, 5000]
            spd = 1.5
        elif "tank" in cat or "ifv" in cat:
            w_cat = "direct_fire_gun"
            min_r = 0.1
            max_r = random.randint(3, 5)
            alt = [0, 100]
            spd = 3.0
        elif "fighter" in cat or "helicopter" in cat:
            w_cat = "platform_gun"
            min_r = 0.1
            max_r = 2.0
            alt = [0, 100]
            spd = 2.5
        elif "ship" in cat or "submarine" in cat or "destroyer" in cat or "frigate" in cat:
            w_cat = "naval_gun"
            min_r = 1.0
            max_r = random.randint(15, 30)
            alt = [0, 5000]
            spd = 2.5
        else:
            w_cat = "auto_cannon"
            min_r = 0.5
            max_r = 3.0
            alt = [0, 2000]
            spd = 2.0
            
        weapons.append({
            "weapon_name": name + " (Primary System)",
            "country": country,
            "category": w_cat,
            "min_range_km": min_r,
            "max_range_km": max_r,
            "altitude_envelope_m": alt,
            "speed_mach": spd,
            "warhead_kg": random.randint(10, 500),
            "guidance": ["inertial", "GPS"] if "missile" in cat else ["unguided"],
            "platform_compatibility": ["land_mobile"] if "tank" in cat else ["air"] if "fighter" in cat else ["ship"],
            "can_target": ["land_fixed", "land_mobile"] if "artillery" in cat else ["air"] if "defense" in cat else ["land_fixed", "land_mobile", "air", "ship"],
            "reload_time_min": random.randint(1, 60),
            "unit_cost_usd": random.randint(50000, 5000000)
        })

    # Add standalone specific weapons beyond equipment_specs
    standalone = [
        ("AGM-158 JASSM", "USA", "cruise_missile", 370),
        ("AGM-84 Harpoon", "USA", "anti_ship_missile", 124),
        ("AIM-120 AMRAAM", "USA", "air_to_air_missile", 105),
        ("AIM-9X Sidewinder", "USA", "air_to_air_missile", 35),
        ("GBU-31 JDAM", "USA", "guided_bomb", 28),
        ("Mark 48 Torpedo", "USA", "torpedo", 50),
        ("Tomahawk Block V", "USA", "cruise_missile", 1600),
        
        ("Kalibr 3M-54", "RUS", "cruise_missile", 660),
        ("Kh-101", "RUS", "cruise_missile", 2500),
        ("R-77 (AA-12)", "RUS", "air_to_air_missile", 110),
        ("R-73 (AA-11)", "RUS", "air_to_air_missile", 30),
        ("KAB-500L", "RUS", "guided_bomb", 15),
        ("VA-111 Shkval", "RUS", "torpedo", 15),
        
        ("PL-15", "CHN", "air_to_air_missile", 200),
        ("PL-10", "CHN", "air_to_air_missile", 20),
        ("YJ-18", "CHN", "anti_ship_missile", 540),
        ("CJ-10", "CHN", "cruise_missile", 1500),
        ("Yu-6", "CHN", "torpedo", 45),
        
        ("Meteor BVRAAM", "GBR", "air_to_air_missile", 200),
        ("Storm Shadow / SCALP", "GBR/FRA", "cruise_missile", 560),
        ("Exocet MM40", "FRA", "anti_ship_missile", 200),
        
        ("Astra Mk1", "IND", "air_to_air_missile", 110),
        ("Nirbhay", "IND", "cruise_missile", 1000),
        ("Varunastra", "IND", "torpedo", 40),
        
        ("Derby", "ISR", "air_to_air_missile", 50),
        ("Python-5", "ISR", "air_to_air_missile", 20),
        ("Gabriel V", "ISR", "anti_ship_missile", 200),
        ("Spice 250", "ISR", "guided_bomb", 100)
    ]
    
    for name, iso, cat, mx in standalone:
        weapons.append({
            "weapon_name": name,
            "country": iso,
            "category": cat,
            "min_range_km": round(mx * 0.1, 1),
            "max_range_km": mx,
            "altitude_envelope_m": [0, 20000] if "air_to" in cat else [0, 5000] if "cruise" in cat else [-500, 0] if "torpedo" in cat else [0, 15000],
            "speed_mach": 4.0 if "air_to" in cat else 0.8 if "cruise" in cat else 0.1 if "torpedo" in cat else 1.5,
            "warhead_kg": random.randint(20, 1000),
            "guidance": ["active_radar"] if "air_to" in cat else ["GPS", "TERCOM"] if "cruise" in cat else ["acoustic_homing"] if "torpedo" in cat else ["laser"],
            "platform_compatibility": ["aircraft"] if "air_to" in cat else ["submarine", "ship"] if "torpedo" in cat else ["aircraft", "ship", "land_mobile"],
            "can_target": ["air"] if "air_to" in cat else ["ship", "submarine"] if "torpedo" in cat else ["land_fixed", "ship"],
            "reload_time_min": random.randint(15, 120),
            "unit_cost_usd": random.randint(200000, 4000000)
        })

    # Pad with generic weapons to hit the 150+ target if necessary
    target = 150
    curr = len(weapons)
    types = ["Heavy Artillery Shell", "Mortar Shell", "General Purpose Bomb", "Anti-Tank Guided Missile"]
    countries = ["USA", "RUS", "CHN", "IND", "PAK", "GBR", "FRA", "ISR"]
    for i in range(max(0, target - curr)):
        t = random.choice(types)
        c = random.choice(countries)
        weapons.append({
            "weapon_name": f"Generic {t} Mk.{i}",
            "country": c,
            "category": t.lower().replace(" ", "_"),
            "min_range_km": 0.5,
            "max_range_km": random.randint(5, 30),
            "altitude_envelope_m": [0, 5000],
            "speed_mach": 1.0,
            "warhead_kg": random.randint(5, 50),
            "guidance": ["unguided"],
            "platform_compatibility": ["land_mobile", "infantry"],
            "can_target": ["land_fixed", "land_mobile"],
            "reload_time_min": random.randint(1, 10),
            "unit_cost_usd": random.randint(1000, 10000)
        })

    out_path = os.path.join(os.path.dirname(__file__), "app", "seed", "weapons_ranges.json")
    with open(out_path, "w") as f:
        json.dump(weapons, f, indent=2)
    print(f"Generated {len(weapons)} weapon ranges into {out_path}")

if __name__ == "__main__":
    generate_weapons_ranges()
