import json
import random

# Generate Alliances
alliances = {
    "NATO": ["USA", "GBR", "FRA", "DEU", "ITA", "CAN", "TUR", "POL", "ESP", "NLD", "BEL", "GRC", "CZE", "PRT", "HUN", "ROU", "BGR", "DNK", "SVK", "NOR", "HRV", "LVA", "EST", "LTU", "SVN", "ALB", "ISL", "MNE", "MKD", "FIN", "SWE"],
    "QUAD": ["USA", "IND", "JPN", "AUS"],
    "AUKUS": ["USA", "GBR", "AUS"],
    "CSTO": ["RUS", "BLR", "KAZ", "ARM", "KGZ", "TJK"],
    "Five Eyes": ["USA", "GBR", "CAN", "AUS", "NZL"],
    "SCO": ["CHN", "RUS", "KAZ", "KGZ", "TJK", "UZB", "IND", "PAK", "IRN"]
}

with open("backend/app/seed/alliances.json", "w") as f:
    json.dump(alliances, f, indent=2)

# Generate Defense Industry
defense_companies = [
    {"name": "Lockheed Martin", "country": "USA", "products": ["F-35 Lightning II", "C-130 Hercules", "PAC-3 Missiles", "Aegis Combat System"]},
    {"name": "Boeing Defense", "country": "USA", "products": ["F/A-18 Super Hornet", "F-15EX", "AH-64 Apache", "CH-47 Chinook"]},
    {"name": "RTX (Raytheon)", "country": "USA", "products": ["Patriot Missile System", "Tomahawk", "AMRAAM", "Standard Missile"]},
    {"name": "General Dynamics", "country": "USA", "products": ["M1 Abrams Tank", "Arleigh Burke-class destroyers", "Virginia-class submarines"]},
    {"name": "Northrop Grumman", "country": "USA", "products": ["B-21 Raider", "Global Hawk UAV", "Minuteman III ICBM"]},
    {"name": "BAE Systems", "country": "GBR", "products": ["Typhoon (components)", "Astute-class submarines", "M777 Howitzer", "Challenger 2 upgrades"]},
    {"name": "Leonardo", "country": "ITA", "products": ["AW159 Wildcat", "Oto Melara naval guns", "Eurofighter avionics"]},
    {"name": "Airbus Defence", "country": "FRA/DEU/ESP", "products": ["A400M Atlas", "Eurofighter Typhoon (partner)"]},
    {"name": "Thales", "country": "FRA", "products": ["Naval Sonars", "Avionics", "Radar systems"]},
    {"name": "Dassault Aviation", "country": "FRA", "products": ["Rafale", "Mirage 2000"]},
    {"name": "Rheinmetall", "country": "DEU", "products": ["Leopard 2 (partner)", "KF51 Panther", "120mm smoothbore guns"]},
    {"name": "Hanwha Aerospace", "country": "KOR", "products": ["K9 Thunder", "K21 IFV"]},
    {"name": "Mitsubishi Heavy Industries", "country": "JPN", "products": ["Type 10 Tank", "F-2 Fighter", "Soryu-class submarines"]},
    {"name": "Naval Group", "country": "FRA", "products": ["Barracuda-class submarines", "Gowind-class corvettes"]},
    {"name": "L3Harris Technologies", "country": "USA", "products": ["Tactical Radios", "Electronic Warfare systems"]},
    {"name": "Huntington Ingalls", "country": "USA", "products": ["Ford-class aircraft carriers", "Burke-class destroyers"]},
    {"name": "Leidos", "country": "USA", "products": ["Cybersecurity", "C4ISR integration"]},
    {"name": "Elbit Systems", "country": "ISR", "products": ["Hermes UAVs", "Iron Fist APS"]},
    {"name": "Israel Aerospace Industries", "country": "ISR", "products": ["Barak MX", "Harop Loitering Munition"]},
    {"name": "Rafael Advanced Defense Systems", "country": "ISR", "products": ["Iron Dome", "Spike ATGM", "Trophy APS"]},
    {"name": "Saab", "country": "SWE", "products": ["JAS 39 Gripen", "Gotland-class submarines", "Erieye AEW&C"]},
    {"name": "Kongsberg", "country": "NOR", "products": ["Naval Strike Missile (NSM)", "NASAMS"]},
    {"name": "Hindustan Aeronautics Limited", "country": "IND", "products": ["Tejas LCA", "Dhruv ALH"]},
    {"name": "ASELSAN", "country": "TUR", "products": ["KORAL EW System", "Radar systems", "Remote Weapon Stations"]},
    {"name": "Rostec (United Aircraft Corp)", "country": "RUS", "products": ["Su-57", "Su-35", "MiG-29"]}
]

with open("backend/app/seed/defense_industry.json", "w") as f:
    json.dump(defense_companies, f, indent=2)

print("Generated alliances.json and defense_industry.json")
