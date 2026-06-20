# KshetraNetra User Guide

Welcome to KshetraNetra. This guide will walk you through the core loop: from creating your first geopolitical scenario to running the simulation and exporting intelligence reports.

## 1. Creating a Scenario
1. **Navigate to the Dashboard**: Open the application (default `http://localhost:3000`).
2. **Command Prompt**: In the center of the screen, you will see the Scenario generation prompt.
3. **Define the Conflict**: Type a plain-english description of the scenario you wish to simulate. 
   * *Example: "China initiates a naval blockade of Taiwan. The US Pacific Fleet moves to intervene, while Japan declares a state of emergency."*
4. **Initialize**: Press **Enter** or click **Simulate**. The backend will parse your prompt, identify key actors, and build a baseline World State.

## 2. The Mission Briefing
Before the first shots are fired, you must review the setup.
1. **Review World State**: The briefing screen displays the identified nations, their starting relations, and the initial forces deployed.
2. **Configure Parameters**: Adjust the **Time Resolution** (e.g., hours, days, or weeks per simulation step).
3. **Commence**: Click **Begin Simulation Run**.

## 3. The Tactical Workspace
This is your primary command center.
* **Tactical Map (Center)**: Displays interactive markers for forces, supply lines, and air defense zones.
  * Use the **Draw** tool to mark areas of interest.
  * Use the **Annotate** tool to drop pins and collaborate with your team.
  * Toggle **Map Views** (top right of the map) to switch between Dark Mode and High-Res Satellite (Terraink).
* **Event Feed (Right Panel - Feed View)**: A live, rolling log of every action happening in the simulation, categorized by domain (Air, Land, Sea, Cyber, Diplomacy).
* **AI Analysis (Right Panel - Chat View)**: Switch the right panel to **Analysis**. Ask the LLM questions like *"What is the current status of the US Carrier Strike Group?"* or *"If India intervenes, how does the balance of power shift?"*

## 4. Controlling the Timeline
* **Playback Controls**: Use the scrubber at the bottom of the screen to Pause, Play, or change speed (1x, 2x, 4x).
* **Event Timeline**: Switch the right panel to **Timeline** to view a vertical, structural tree of events. Click any node to instantly jump the map to that moment in time.

## 5. Exporting and Reporting
Once the simulation reaches an end-state (or whenever you choose to pause):
1. **Outcome Summary**: A modal will appear detailing the victor, casualties, and geopolitical shifts.
2. **Export PDF**: Click the **PDF** button in the top header. KshetraNetra will generate a professional intelligence brief containing map snapshots, chronological event logs, and the AI's final analysis.
3. **Export HTML Replay**: Click **REPLAY** to download an interactive, standalone HTML file that you can email to stakeholders to let them step through the map themselves.
4. **Share Link**: Click **SHARE** to generate a secure URL for immediate web access.
