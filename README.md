# Drismi-AXD

A repository designed to facilitate the integration of customizable UIs within a dynamic simulator using Socket.IO and ProtoPie Connect.

## Overview

This project enables real-time communication between a simulator, a Python-based Socket.IO server, and customizable user interfaces created with ProtoPie. The architecture uses bridge applications to connect different components through Socket.IO, allowing vehicle telemetry data and map positioning information to flow seamlessly between systems.

## Repository Structure

### Main Components

#### `protopie-connect-Drismi-server/`
Contains the core implementation files:

- **`workspace_dashboard_test/`** - Main working directory containing:
  - **`ProtoPie/`** - Bridge application that connects ProtoPie Connect with the Python server. Handles bidirectional communication for vehicle telemetry data (speed, gear, power, RPM) and map positioning (latitude, longitude, angle).
  - **`VI-Python/`** - Python Socket.IO server implementation:
    - `sio_server.py` - Async Socket.IO server that receives data and broadcasts to connected clients
    - `dashboard_main.py` - Main client that receives UDP data from the simulator and forwards it via Socket.IO
    - `static/` - Contains Mapbox integration for map visualization with real-time vehicle positioning

- **`Version1/`** and **`Version2/`** - Earlier development versions of the bridge application

- **`.pie` files** - ProtoPie prototype files for the dashboard UI

#### `protopie-connect-bridge-app-boilerplate/`
A boilerplate template for creating ProtoPie Connect bridge applications. Includes example functionality for date, time, and weather data via OpenWeather API.

#### `protopie-connect-home-assistant-bridge-app/`
Bridge application example for Home Assistant integration, demonstrating light brightness control through ProtoPie interfaces.

## Architecture

The system follows this data flow:

1. **Simulator** → UDP data transmission
2. **Python Client (`dashboard_main.py`)** → Receives UDP data, converts and emits via Socket.IO
3. **Python Server (`sio_server.py`)** → Broadcasts data to all connected clients
4. **Bridge App (`ProtoPie/index.js`)** → Receives data from Python server, forwards to ProtoPie Connect
5. **ProtoPie Connect** → Displays data on customizable UI prototypes

## Supported Telemetry Data

- **Vehicle Telemetry**: Speed, Gear, Power, RPM
- **Map Positioning**: Latitude, Longitude, Angle/Bearing
- **Disc Frame Data**: X, Y, YAW coordinates

## Technologies

- **Socket.IO** - Real-time bidirectional communication
- **ProtoPie Connect** - UI prototype connection platform
- **Node.js** - Bridge application runtime
- **Python (aiohttp, python-socketio)** - Async server implementation
- **Mapbox GL JS** - Map visualization with real-time vehicle tracking

## Getting Started

### Prerequisites
- Node.js
- Python 3.x
- ProtoPie Connect running on `localhost:9981`

### Installation

1. **Start the Python Socket.IO Server**:
   ```bash
   cd protopie-connect-Drismi-server/workspace_dashboard_test/VI-Python
   pip install aiohttp python-socketio geographiclib
   python sio_server.py
   ```

2. **Start the Bridge Application**:
   ```bash
   cd protopie-connect-Drismi-server/workspace_dashboard_test/ProtoPie
   npm install
   npm start
   ```

3. **Launch ProtoPie Connect** and load your `.pie` prototype file

4. **Run the Simulator Data Client** (when connected to the simulator):
   ```bash
   cd protopie-connect-Drismi-server/workspace_dashboard_test/VI-Python
   python dashboard_main.py
   ```

## Contribution Guidelines

Make modifications exclusively in the `protopie-connect-Drismi-server/workspace_dashboard_test` folder.