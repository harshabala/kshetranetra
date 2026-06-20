import json
import random

def generate_bases(base_type, prefix_list, num):
    bases = []
    countries = ["USA", "CHN", "RUS", "GBR", "FRA", "IND", "DEU", "JPN", "KOR", "AUS", "TUR", "ITA"]
    
    for i in range(num):
        country = random.choice(countries)
        lat = random.uniform(-50.0, 70.0)
        lng = random.uniform(-180.0, 180.0)
        prefix = random.choice(prefix_list)
        name = f"{country} {prefix} {i+1}"
        bases.append({
            "id": f"{base_type.upper()}-{i:03d}",
            "name": name,
            "country": country,
            "type": base_type,
            "coordinates": {"lat": round(lat, 4), "lng": round(lng, 4)},
            "capacity": random.randint(10, 100) if base_type == "air" else random.randint(5, 50)
        })
    return bases

naval_bases = generate_bases("naval", ["Naval Station", "Fleet Base", "Submarine Base"], 200)
air_bases = generate_bases("air", ["Air Force Base", "Air Base", "Flight Station"], 200)

with open("backend/app/seed/naval_bases.json", "w") as f:
    json.dump(naval_bases, f, indent=2)

with open("backend/app/seed/air_bases.json", "w") as f:
    json.dump(air_bases, f, indent=2)

print("Generated 200 naval bases and 200 air bases in seed directory.")
