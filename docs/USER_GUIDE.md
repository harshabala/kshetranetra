# KshetraNetra User Guide

Welcome to KshetraNetra. This guide walks you through the core loop: from creating your first geopolitical scenario to running the simulation and exporting intelligence reports.

## 1. Creating A Scenario
1. **Navigate to the Dashboard**: Open the application (default `http://localhost:3000`).
2. **Command Prompt**: Find the scenario generation prompt in the center of the screen.
3. **Define the Conflict**: Type a plain English description of the scenario you wish to simulate. 
   * *Example: "China initiates a naval blockade of Taiwan. The US Pacific Fleet moves to intervene, while Japan declares a state of emergency."*
4. **Initialize**: Press **Enter** or click **Simulate**. The backend parses your prompt, identifies key actors, and builds a baseline world state.

## 2. The Mission Briefing
Review the setup before the simulation begins.
1. **Review World State**: The briefing screen displays the identified nations, starting relations, and initial forces.
2. **Configure Parameters**: Adjust the **Time Resolution** (e.g., hours, days, or weeks per simulation step).
3. **Commence**: Click **Begin simulation run**.

## 3. The Tactical Workspace
This is your primary command center.
* **Tactical Map (Center)**: Displays interactive markers for forces, supply lines, and air defense zones.
  * Use the **Draw** tool to mark areas of interest.
  * Use the **Annotate** tool to drop pins and collaborate with your team.
  * Toggle **Map Views** (top right of the map) to switch between dark mode and high-resolution satellite imagery (Terraink).
* **Event Feed (Right Panel - Feed View)**: A live log of every action happening in the simulation, categorized by domain (air, land, sea, cyber, diplomacy).
* **AI Analysis (Right Panel - Chat View)**: Switch the right panel to **Analysis**. Ask the LLM questions like *"What is the current status of the US Carrier Strike Group?"* or *"If India intervenes, how does the balance of power shift?"*

## 4. Controlling The Timeline
* **Playback Controls**: Use the scrubber at the bottom of the screen to pause, play, or change speed (1x, 2x, 4x).
* **Event Timeline**: Switch the right panel to **Timeline** to view a vertical tree of events. Click any node to instantly jump the map to that moment in time.

## 5. Exporting And Reporting
When the simulation ends or pauses:
1. **Outcome Summary**: A modal details the victor, casualties, and geopolitical shifts.
2. **Export PDF**: Click the **PDF** button in the top header. KshetraNetra generates an intelligence brief containing map snapshots, event logs, and final analysis.
3. **Export HTML Replay**: Click **REPLAY** to download an interactive HTML file that stakeholders can step through themselves.
4. **Share Link**: Click **SHARE** to generate a secure URL for immediate web access.
