import json
import os

def generate_sanctions():
    data = [
        {
            "target": "North Korea",
            "iso": "PRK",
            "type": "comprehensive_sanctions",
            "imposing_body": "UNSC",
            "resolution": "UNSCR 2397 (2017)",
            "restrictions": ["All arms imports/exports prohibited", "Luxury goods ban", "Coal/iron/textiles export cap", "Financial sanctions on designated entities"],
            "impact_on_simulation": "Cannot import new weapons systems. Limited fuel supplies. Relies on indigenous production and illicit networks.",
            "active_since": "2006",
            "countries_enforcing": ["USA", "EU", "JPN", "KOR", "AUS"]
        },
        {
            "target": "Iran",
            "iso": "IRN",
            "type": "comprehensive_sanctions",
            "imposing_body": "USA/EU",
            "resolution": "JCPOA Withdrawal (2018)",
            "restrictions": ["Banking restrictions (SWIFT ban)", "Oil export suppression", "Dual-use technology embargo"],
            "impact_on_simulation": "Procurement of advanced aerospace components restricted. Heavy reliance on asymmetric warfare and proxy networks (Axis of Resistance).",
            "active_since": "2018",
            "countries_enforcing": ["USA", "EU", "GBR", "CAN"]
        },
        {
            "target": "Russia",
            "iso": "RUS",
            "type": "comprehensive_sanctions",
            "imposing_body": "USA/EU/G7",
            "resolution": "Executive Orders / EU Council Directives",
            "restrictions": ["Full blocking sanctions on major banks", "Semiconductor and advanced tech export freeze", "Oil price cap", "Freezing of sovereign reserves"],
            "impact_on_simulation": "Severely degraded ability to mass-produce 5th-gen aircraft and precision-guided munitions. Resort to purchasing UAVs and artillery from PRK and IRN.",
            "active_since": "2014",
            "countries_enforcing": ["USA", "EU", "GBR", "CAN", "JPN", "AUS"]
        },
        {
            "target": "Syria",
            "iso": "SYR",
            "type": "comprehensive_sanctions",
            "imposing_body": "USA/EU",
            "resolution": "Caesar Act (2020)",
            "restrictions": ["Sanctions on anyone doing business with Assad regime", "Oil embargo", "Freeze on reconstruction aid"],
            "impact_on_simulation": "Syrian Arab Army relies entirely on Russian and Iranian subsidies. Infrastructure remains critically vulnerable.",
            "active_since": "2011",
            "countries_enforcing": ["USA", "EU"]
        },
        {
            "target": "China",
            "iso": "CHN",
            "type": "targeted_sanctions",
            "imposing_body": "USA",
            "resolution": "Entity List & CHIPS Act (2022)",
            "restrictions": ["Ban on sub-14nm semiconductor exports", "GPU/AI chip export limits", "Entity list sanctions on PLA-linked tech firms"],
            "impact_on_simulation": "Accelerates indigenous semiconductor development efforts. Slight friction in AI-driven C4ISR procurement timelines.",
            "active_since": "2019",
            "countries_enforcing": ["USA", "NLD", "JPN"]
        },
        {
            "target": "Venezuela",
            "iso": "VEN",
            "type": "comprehensive_sanctions",
            "imposing_body": "USA",
            "resolution": "EO 13850",
            "restrictions": ["Oil sector sanctions (PdVSA)", "Gold sector sanctions", "Central Bank block"],
            "impact_on_simulation": "Conventional military readiness extremely low due to lack of spare parts for Russian-supplied equipment. Focus on internal security.",
            "active_since": "2019",
            "countries_enforcing": ["USA", "EU", "CAN"]
        },
        {
            "target": "Yemen (Houthis)",
            "iso": "YEM",
            "type": "arms_embargo",
            "imposing_body": "UNSC",
            "resolution": "UNSCR 2216 (2015)",
            "restrictions": ["Targeted arms embargo on Houthi leadership", "Asset freezes"],
            "impact_on_simulation": "Weapons must be smuggled via maritime routes or IRGC networks. High use of loitering munitions and modified older platforms.",
            "active_since": "2015",
            "countries_enforcing": ["UN Member States"]
        },
        {
            "target": "Libya",
            "iso": "LBY",
            "type": "arms_embargo",
            "imposing_body": "UNSC",
            "resolution": "UNSCR 1970 (2011)",
            "restrictions": ["Full arms embargo", "Ban on mercenary deployments (routinely violated)"],
            "impact_on_simulation": "Proliferation of foreign-supplied drones (TB2, Wing Loong) and PMC fighters (Wagner) operating outside official state structures.",
            "active_since": "2011",
            "countries_enforcing": ["UN Member States"]
        },
        {
            "target": "Myanmar",
            "iso": "MMR",
            "type": "arms_embargo",
            "imposing_body": "USA/EU/GBR",
            "resolution": "Multiple EOs",
            "restrictions": ["Arms embargo", "Aviation fuel restrictions", "Sanctions on state conglomerates (MEHL)"],
            "impact_on_simulation": "Tatmadaw relies on Chinese and Russian arms supplies. Deep internal focus against ethnic armed organizations.",
            "active_since": "2021",
            "countries_enforcing": ["USA", "EU", "GBR", "CAN"]
        },
        {
            "target": "Somalia",
            "iso": "SOM",
            "type": "arms_embargo",
            "imposing_body": "UNSC",
            "resolution": "UNSCR 733",
            "restrictions": ["Embargo on Al-Shabaab", "Restrictions on heavy weapons to federal government"],
            "impact_on_simulation": "Limits the ability of the SNA to field heavy armor or fixed-wing combat aircraft against insurgent forces.",
            "active_since": "1992",
            "countries_enforcing": ["UN Member States"]
        },
        {
            "target": "Central African Republic",
            "iso": "CAF",
            "type": "arms_embargo",
            "imposing_body": "UNSC",
            "resolution": "UNSCR 2127",
            "restrictions": ["Arms embargo with exemptions for state forces upon notification"],
            "impact_on_simulation": "High reliance on foreign PMC assistance and bilateral donations for any mechanized capability.",
            "active_since": "2013",
            "countries_enforcing": ["UN Member States"]
        },
        {
            "target": "South Sudan",
            "iso": "SSD",
            "type": "arms_embargo",
            "imposing_body": "UNSC",
            "resolution": "UNSCR 2428",
            "restrictions": ["Complete prohibition on arms supply", "Travel bans"],
            "impact_on_simulation": "Military forces operate almost entirely light infantry formations with legacy cold-war technicals.",
            "active_since": "2018",
            "countries_enforcing": ["UN Member States"]
        },
        {
            "target": "Mali",
            "iso": "MLI",
            "type": "targeted_sanctions",
            "imposing_body": "ECOWAS / UNSC",
            "resolution": "UNSCR 2374",
            "restrictions": ["Asset freezes and travel bans on individuals obstructing peace agreements"],
            "impact_on_simulation": "Transition away from French/EU security assistance towards Russian PMC integration.",
            "active_since": "2017",
            "countries_enforcing": ["UN Member States", "ECOWAS"]
        },
        {
            "target": "Democratic Republic of the Congo",
            "iso": "COD",
            "type": "arms_embargo",
            "imposing_body": "UNSC",
            "resolution": "UNSCR 1493",
            "restrictions": ["Embargo applies to non-governmental entities and armed groups operating in the East"],
            "impact_on_simulation": "State forces can arm, but vast proliferation of small arms to rebel groups (M23, ADF) via porous borders.",
            "active_since": "2003",
            "countries_enforcing": ["UN Member States"]
        }
    ]

    out_path = os.path.join(os.path.dirname(__file__), "app", "seed", "sanctions_embargoes.json")
    with open(out_path, "w") as f:
        json.dump(data, f, indent=2)
    print(f"Generated {len(data)} sanctions into {out_path}")

if __name__ == "__main__":
    generate_sanctions()
