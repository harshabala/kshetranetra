import json
import os

def generate_orbat_templates():
    templates = [
        {
            "scenario": "India vs China Border Escalation",
            "sides": [
                {
                    "name": "India",
                    "iso": "IND",
                    "deployed_forces": [
                        {
                            "unit_name": "XIV Corps (Fire & Fury - Leh)",
                            "unit_type": "corps",
                            "location": {"lat": 34.16, "lng": 77.58},
                            "personnel": 45000,
                            "equipment": [{"item": "T-90S", "qty": 120}, {"item": "BMP-2", "qty": 200}, {"item": "Dhanush 155mm", "qty": 60}],
                            "readiness": 0.85,
                            "supply_days": 30
                        },
                        {
                            "unit_name": "XXXIII Corps (Trishakti - Sukna)",
                            "unit_type": "corps",
                            "location": {"lat": 26.79, "lng": 88.36},
                            "personnel": 60000,
                            "equipment": [{"item": "Arjun Mk.1A", "qty": 40}, {"item": "BrahMos Platoon", "qty": 8}],
                            "readiness": 0.90,
                            "supply_days": 45
                        },
                        {
                            "unit_name": "Western Air Command Forward Bases",
                            "unit_type": "air_command",
                            "location": {"lat": 30.37, "lng": 76.77},
                            "personnel": 5000,
                            "equipment": [{"item": "Su-30MKI", "qty": 48}, {"item": "Rafale", "qty": 18}, {"item": "S-400 Triumf", "qty": 2}],
                            "readiness": 0.95,
                            "supply_days": 15
                        }
                    ]
                },
                {
                    "name": "China",
                    "iso": "CHN",
                    "deployed_forces": [
                        {
                            "unit_name": "Xinjiang Military District",
                            "unit_type": "district",
                            "location": {"lat": 38.30, "lng": 78.43},
                            "personnel": 70000,
                            "equipment": [{"item": "Type 15 (Light Tank)", "qty": 180}, {"item": "ZBD-04A", "qty": 250}, {"item": "PLZ-05 155mm", "qty": 80}],
                            "readiness": 0.88,
                            "supply_days": 40
                        },
                        {
                            "unit_name": "Western Theater Command Air Force (Hotan)",
                            "unit_type": "air_command",
                            "location": {"lat": 37.03, "lng": 79.86},
                            "personnel": 6000,
                            "equipment": [{"item": "J-20 Mighty Dragon", "qty": 24}, {"item": "J-16", "qty": 60}, {"item": "HQ-9B", "qty": 6}],
                            "readiness": 0.92,
                            "supply_days": 20
                        },
                        {
                            "unit_name": "PLARF 64th Base (Lanzhou)",
                            "unit_type": "missile_base",
                            "location": {"lat": 36.06, "lng": 103.83},
                            "personnel": 8000,
                            "equipment": [{"item": "DF-26", "qty": 40}],
                            "readiness": 0.99,
                            "supply_days": 60
                        }
                    ]
                }
            ]
        },
        {
            "scenario": "Taiwan Strait Blockade Simulation",
            "sides": [
                {
                    "name": "China",
                    "iso": "CHN",
                    "deployed_forces": [
                        {
                            "unit_name": "Eastern Theater Command Navy (Ningbo)",
                            "unit_type": "fleet",
                            "location": {"lat": 29.87, "lng": 121.54},
                            "personnel": 35000,
                            "equipment": [{"item": "Type 055 Renhai", "qty": 4}, {"item": "Type 052D Luyang-III", "qty": 12}, {"item": "Type 039A/B Yuan", "qty": 15}],
                            "readiness": 0.95,
                            "supply_days": 60
                        },
                        {
                            "unit_name": "Fujian CSG",
                            "unit_type": "carrier_strike_group",
                            "location": {"lat": 26.08, "lng": 119.30},
                            "personnel": 5000,
                            "equipment": [{"item": "Fujian (Aircraft Carrier)", "qty": 1}, {"item": "J-15 Flying Shark", "qty": 40}],
                            "readiness": 0.85,
                            "supply_days": 30
                        },
                        {
                            "unit_name": "Eastern Theater Command Ground Force 71st Group Army",
                            "unit_type": "army_group",
                            "location": {"lat": 30.59, "lng": 114.30},
                            "personnel": 60000,
                            "equipment": [{"item": "Type 99A", "qty": 200}, {"item": "ZBD-04A", "qty": 400}],
                            "readiness": 0.90,
                            "supply_days": 45
                        }
                    ]
                },
                {
                    "name": "Taiwan (Proxy via USA in simulation terms)",
                    "iso": "USA",
                    "deployed_forces": [
                        {
                            "unit_name": "US 7th Fleet CSG (Yokosuka Deployment)",
                            "unit_type": "carrier_strike_group",
                            "location": {"lat": 21.32, "lng": 126.98},
                            "personnel": 7500,
                            "equipment": [{"item": "Gerald R. Ford-class CVN", "qty": 1}, {"item": "Arleigh Burke-class DDG", "qty": 4}, {"item": "F-35C Lightning II", "qty": 36}],
                            "readiness": 0.98,
                            "supply_days": 90
                        },
                        {
                            "unit_name": "ROCAF 4th Tactical Fighter Wing (Chiayi)",
                            "unit_type": "wing",
                            "location": {"lat": 23.46, "lng": 120.39},
                            "personnel": 3000,
                            "equipment": [{"item": "F-16V Viper", "qty": 60}, {"item": "Patriot PAC-3", "qty": 4}],
                            "readiness": 0.95,
                            "supply_days": 15
                        }
                    ]
                }
            ]
        },
        {
            "scenario": "Baltic States Hybrid Incursion",
            "sides": [
                {
                    "name": "Russia",
                    "iso": "RUS",
                    "deployed_forces": [
                        {
                            "unit_name": "Western Military District 1st Guards Tank Army",
                            "unit_type": "army",
                            "location": {"lat": 55.75, "lng": 37.61},
                            "personnel": 45000,
                            "equipment": [{"item": "T-90M", "qty": 150}, {"item": "BMP-3", "qty": 300}, {"item": "Iskander-M", "qty": 12}],
                            "readiness": 0.80,
                            "supply_days": 20
                        },
                        {
                            "unit_name": "Kaliningrad Special Region (11th Army Corps)",
                            "unit_type": "corps",
                            "location": {"lat": 54.71, "lng": 20.45},
                            "personnel": 20000,
                            "equipment": [{"item": "T-72B3", "qty": 100}, {"item": "S-400 Triumf", "qty": 4}, {"item": "Bastion-P", "qty": 2}],
                            "readiness": 0.95,
                            "supply_days": 30
                        }
                    ]
                },
                {
                    "name": "NATO (Proxy USA/GBR/FRA)",
                    "iso": "USA",
                    "deployed_forces": [
                        {
                            "unit_name": "NATO eFP Battlegroup Estonia (Tapa)",
                            "unit_type": "battlegroup",
                            "location": {"lat": 59.26, "lng": 25.96},
                            "personnel": 1200,
                            "equipment": [{"item": "Challenger 2", "qty": 14}, {"item": "Leclerc", "qty": 14}, {"item": "CV90", "qty": 30}],
                            "readiness": 0.99,
                            "supply_days": 10
                        },
                        {
                            "unit_name": "US Army V Corps (Forward - Poznan)",
                            "unit_type": "corps",
                            "location": {"lat": 52.40, "lng": 16.92},
                            "personnel": 15000,
                            "equipment": [{"item": "M1A2 SEPv3 Abrams", "qty": 80}, {"item": "M2A3 Bradley", "qty": 120}, {"item": "HIMARS", "qty": 18}],
                            "readiness": 0.90,
                            "supply_days": 45
                        }
                    ]
                }
            ]
        },
        {
            "scenario": "Israel-Lebanon Border Conflict",
            "sides": [
                {
                    "name": "Israel",
                    "iso": "ISR",
                    "deployed_forces": [
                        {
                            "unit_name": "IDF Northern Command (36th Division)",
                            "unit_type": "division",
                            "location": {"lat": 33.00, "lng": 35.50},
                            "personnel": 25000,
                            "equipment": [{"item": "Merkava Mk IV", "qty": 160}, {"item": "Namer APC", "qty": 200}, {"item": "Iron Dome Battery", "qty": 3}],
                            "readiness": 0.98,
                            "supply_days": 60
                        },
                        {
                            "unit_name": "IAF Ramat David Airbase",
                            "unit_type": "airbase",
                            "location": {"lat": 32.66, "lng": 35.18},
                            "personnel": 2000,
                            "equipment": [{"item": "F-35I Adir", "qty": 24}, {"item": "F-15I Ra'am", "qty": 25}, {"item": "AH-64A Peten", "qty": 18}],
                            "readiness": 0.99,
                            "supply_days": 45
                        }
                    ]
                },
                {
                    "name": "Hezbollah (Irregular)",
                    "iso": "SYR", 
                    "deployed_forces": [
                        {
                            "unit_name": "Radwan Special Forces (South Lebanon)",
                            "unit_type": "brigade",
                            "location": {"lat": 33.30, "lng": 35.40},
                            "personnel": 5000,
                            "equipment": [{"item": "Kornet ATGM", "qty": 100}, {"item": "Zelzal-2 Rocket", "qty": 50}],
                            "readiness": 0.85,
                            "supply_days": 90
                        },
                        {
                            "unit_name": "Bekaa Valley Strategic Rocket Force",
                            "unit_type": "brigade",
                            "location": {"lat": 33.80, "lng": 36.00},
                            "personnel": 3000,
                            "equipment": [{"item": "Fateh-110 PGM", "qty": 30}, {"item": "Katyusha MRLS", "qty": 200}],
                            "readiness": 0.90,
                            "supply_days": 45
                        }
                    ]
                }
            ]
        },
        {
            "scenario": "India-Pakistan LOC Escalation",
            "sides": [
                {
                    "name": "India",
                    "iso": "IND",
                    "deployed_forces": [
                        {
                            "unit_name": "XV Corps (Chinar - Srinagar)",
                            "unit_type": "corps",
                            "location": {"lat": 34.08, "lng": 74.79},
                            "personnel": 65000,
                            "equipment": [{"item": "T-72M1 Ajeya", "qty": 100}, {"item": "BMP-2 Sarath", "qty": 300}, {"item": "Pinaka MLRS", "qty": 12}],
                            "readiness": 0.92,
                            "supply_days": 30
                        },
                        {
                            "unit_name": "XVI Corps (White Knight - Nagrota)",
                            "unit_type": "corps",
                            "location": {"lat": 32.78, "lng": 74.89},
                            "personnel": 55000,
                            "equipment": [{"item": "T-90S Bhishma", "qty": 80}, {"item": "Dhanush 155mm", "qty": 40}],
                            "readiness": 0.90,
                            "supply_days": 30
                        }
                    ]
                },
                {
                    "name": "Pakistan",
                    "iso": "PAK",
                    "deployed_forces": [
                        {
                            "unit_name": "X Corps (Rawalpindi)",
                            "unit_type": "corps",
                            "location": {"lat": 33.60, "lng": 73.04},
                            "personnel": 90000,
                            "equipment": [{"item": "Al-Khalid MBT", "qty": 150}, {"item": "Type 59", "qty": 200}, {"item": "A-100 MRLS", "qty": 18}],
                            "readiness": 0.88,
                            "supply_days": 25
                        },
                        {
                            "unit_name": "FCNA (Gilgit)",
                            "unit_type": "division",
                            "location": {"lat": 35.92, "lng": 74.31},
                            "personnel": 20000,
                            "equipment": [{"item": "M113 APC", "qty": 50}, {"item": "105mm Howitzer", "qty": 30}],
                            "readiness": 0.85,
                            "supply_days": 20
                        }
                    ]
                }
            ]
        }
    ]

    out_path = os.path.join(os.path.dirname(__file__), "app", "seed", "orbat_templates.json")
    with open(out_path, "w") as f:
        json.dump(templates, f, indent=2)
    print(f"Generated 5 ORBAT scenarios into {out_path}")

if __name__ == "__main__":
    generate_orbat_templates()
