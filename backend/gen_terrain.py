import json
import random

def generate_terrain():
    terrains = []
    
    # Specific ones requested by user
    fixed_zones = [
        {"name": "Ladakh Aksai Chin Plateau", "terrain": "mountain"},
        {"name": "India-Pakistan LOC (Kashmir)", "terrain": "mountain"},
        {"name": "Taiwan Strait", "terrain": "coastal"},
        {"name": "Korean DMZ", "terrain": "plains"},
        {"name": "Suwalki Gap", "terrain": "plains"},
        {"name": "Kaliningrad", "terrain": "urban"},
        {"name": "Crimea", "terrain": "coastal"},
        {"name": "South China Sea Islands (Spratlys)", "terrain": "coastal"},
        {"name": "Persian Gulf", "terrain": "coastal"},
        {"name": "Horn of Africa (Bab el-Mandeb)", "terrain": "coastal"},
        {"name": "Sahel (Mali/Niger)", "terrain": "desert"},
        {"name": "Baltic States (Estonia/Latvia)", "terrain": "plains"},
        {"name": "Arctic (Svalbard/Greenland)", "terrain": "arctic"},
        {"name": "Falkland Islands", "terrain": "coastal"},
        {"name": "Kashmir Valley", "terrain": "mountain"},
        {"name": "Golan Heights", "terrain": "mountain"},
        {"name": "Sinai Peninsula", "terrain": "desert"},
        {"name": "Hindu Kush", "terrain": "mountain"},
        {"name": "Mekong Delta", "terrain": "riverine"},
        {"name": "Strait of Malacca", "terrain": "coastal"},
        # Additional hot spots
        {"name": "Donbas (Eastern Ukraine)", "terrain": "urban"},
        {"name": "Arunachal Pradesh (LAC East)", "terrain": "jungle"},
        {"name": "Daraa Region (Syria)", "terrain": "urban"},
        {"name": "Hodeidah Port (Yemen)", "terrain": "urban"},
        {"name": "Senkaku Islands", "terrain": "coastal"},
        {"name": "Kurile Islands", "terrain": "arctic"},
        {"name": "Nagorno-Karabakh", "terrain": "mountain"},
        {"name": "Diego Garcia", "terrain": "coastal"},
        {"name": "Guam", "terrain": "coastal"},
        {"name": "Okinawa", "terrain": "coastal"},
        {"name": "Kalapani Border", "terrain": "mountain"}
    ]
    
    # Fill remaining to make exactly 50
    terrain_types = ["mountain", "desert", "jungle", "urban", "coastal", "arctic", "plains", "riverine"]
    
    for i in range(50 - len(fixed_zones)):
        fixed_zones.append({
            "name": f"Strategic Sector Alpha-{i}",
            "terrain": random.choice(terrain_types)
        })
        
    for zone in fixed_zones:
        ttype = zone["terrain"]
        
        # Terrain specific multipliers
        if ttype == "mountain":
            elev = [2000, 6000]
            mov = round(random.uniform(0.1, 0.3), 2)
            cov = random.randint(7, 10)
        elif ttype == "desert":
            elev = [0, 500]
            mov = round(random.uniform(0.7, 0.9), 2)
            cov = random.randint(1, 4)
        elif ttype == "jungle":
            elev = [0, 1500]
            mov = round(random.uniform(0.2, 0.4), 2)
            cov = random.randint(8, 10)
        elif ttype == "urban":
            elev = [0, 300]
            mov = round(random.uniform(0.1, 0.3), 2)
            cov = random.randint(9, 10)
        elif ttype == "coastal":
            elev = [0, 100]
            mov = round(random.uniform(0.8, 1.0), 2)
            cov = random.randint(2, 5)
        elif ttype == "arctic":
            elev = [0, 3000]
            mov = round(random.uniform(0.1, 0.3), 2)
            cov = random.randint(3, 8)
        elif ttype == "plains":
            elev = [100, 800]
            mov = round(random.uniform(0.9, 1.0), 2)
            cov = random.randint(1, 3)
        elif ttype == "riverine":
            elev = [0, 200]
            mov = round(random.uniform(0.3, 0.6), 2)
            cov = random.randint(4, 7)
            
        # Random bounding box
        lat = random.uniform(-60, 60)
        lng = random.uniform(-180, 180)
        
        terrains.append({
            "name": zone["name"],
            "bounding_box": {
                "sw": {"lat": round(lat - 1.0, 4), "lng": round(lng - 1.0, 4)},
                "ne": {"lat": round(lat + 1.0, 4), "lng": round(lng + 1.0, 4)}
            },
            "terrain_type": ttype,
            "elevation_range_m": elev,
            "movement_modifier": mov,
            "cover_rating": cov,
            "key_features": [f"Strategic Point {random.randint(1, 99)}", "Main Supply Route Alpha"],
            "strategic_notes": f"Highly contested {ttype} environment. Forces must account for restricted mobility and extreme weather vectors."
        })
        
        # Hand-tune a few key features for realism based on the fixed zones requested
        if zone["name"] == "Ladakh Aksai Chin Plateau":
            terrains[-1]["key_features"] = ["Siachen Glacier", "Karakoram Pass", "Depsang Plains", "Pangong Tso"]
        if zone["name"] == "Suwalki Gap":
            terrains[-1]["key_features"] = ["Highway 8", "Suwalki Landscape Park", "Augustow Canal"]

    with open("backend/app/seed/terrain_data.json", "w") as f:
        json.dump(terrains, f, indent=2)

if __name__ == "__main__":
    generate_terrain()
    print("Generated 50 terrain conflict zones into backend/app/seed/terrain_data.json")
